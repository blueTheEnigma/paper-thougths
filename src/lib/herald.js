import { Database } from './db.js';

/**
 * Format Nigerian mobile numbers to international 234 standard.
 * e.g., "08031234567" -> "2348031234567"
 * Invariant: Statically adheres to workspace rule 'whatsapp-nigerian-formatting'.
 */
export function formatNigerianPhone(phone) {
  if (!phone) return null;
  const digitsOnly = phone.toString().replace(/\D/g, '');
  if (!digitsOnly) return null;

  // Standard 11-digit Nigerian local number starting with 0
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return `234${digitsOnly.slice(1)}`;
  }
  // 13-digit number starting with 234
  if (digitsOnly.length === 13 && digitsOnly.startsWith('234')) {
    return digitsOnly;
  }
  // 10-digit number missing leading 0
  if (digitsOnly.length === 10 && (digitsOnly.startsWith('7') || digitsOnly.startsWith('8') || digitsOnly.startsWith('9'))) {
    return `234${digitsOnly}`;
  }

  return digitsOnly;
}

/**
 * Mathematical Idempotency Guard:
 * Checks if a message has already been broadcast. If not, claims the key atomically.
 * Returns true if safe to proceed, false if already dispatched.
 */
async function claimIdempotencyKey(idempotencyKey, { channelType, recipient, ritualType }) {
  if (!idempotencyKey) return true;

  try {
    const res = await Database.query(`
      INSERT INTO herald_dispatches (idempotency_key, channel_type, recipient, ritual_type)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id
    `, [idempotencyKey, channelType, recipient, ritualType]);

    // If rowCount === 0, the key already existed!
    return res.length > 0;
  } catch (err) {
    console.error('Failed to claim herald idempotency key:', err);
    // If DB check fails, fail-safe to avoid duplicate spam
    return false;
  }
}

/**
 * Atomic idempotency guard for incoming WhatsApp webhook messages.
 * Returns true if this messageId has never been processed before; false if duplicate.
 */
export async function claimWebhookMessageId(messageId, remoteJid = 'unknown') {
  if (!messageId) return true;
  return claimIdempotencyKey(`webhook_msg_${messageId}`, {
    channelType: 'webhook_inbound',
    recipient: remoteJid,
    ritualType: 'messages_upsert'
  });
}

/**
 * Mark an idempotency record with error status if sending failed
 */
async function markDispatchError(idempotencyKey, errorMessage) {
  try {
    await Database.query(`
      UPDATE herald_dispatches
      SET sent_successfully = FALSE, error_message = $1
      WHERE idempotency_key = $2
    `, [errorMessage, idempotencyKey]);
  } catch (err) {
    console.error('Failed to mark herald dispatch error:', err);
  }
}

/**
 * Low-level dispatch helper to call Evolution API
 */
async function callEvolutionApi(endpoint, body) {
  const baseUrl = process.env.HERALD_API_URL?.trim();
  const apiKey = process.env.HERALD_API_KEY?.trim();
  const instance = process.env.HERALD_INSTANCE_NAME || 'pt-herald';

  if (!apiKey || !baseUrl) {
    console.warn('Skipping Herald dispatch: HERALD_API_URL or HERALD_API_KEY is not configured in env');
    return null;
  }

  const cleanBase = baseUrl.replace(/\/+$/, '');
  const url = `${cleanBase}/message/${endpoint}/${instance}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await res.json();
    if (!res.ok) {
      console.error(`[Evolution API Error Response]:`, JSON.stringify(data));
      const errMsg = Array.isArray(data.response?.message) 
        ? data.response.message.join(', ') 
        : (data.response?.message || data.message || data.error || `HTTP ${res.status}`);
      throw new Error(errMsg);
    }
    return data;
  } catch (err) {
    console.error(`Evolution API call failed for [${endpoint}]:`, err.message);
    throw err;
  }
}

/**
 * Normalize a phone number or JID into a valid WhatsApp JID for Evolution API `mentioned`.
 * Preserves existing `@lid` / `@s.whatsapp.net` JIDs; converts bare phone digits to `@s.whatsapp.net`.
 */
export function normalizeMentionJid(mention) {
  if (!mention) return null;
  const raw = String(mention).trim();
  if (!raw) return null;
  if (raw.includes('@')) return raw;
  const formatted = formatNigerianPhone(raw);
  return formatted ? `${formatted}@s.whatsapp.net` : null;
}

const groupParticipantsCache = new Map();
const GROUP_PARTICIPANTS_TTL_MS = 60 * 1000;

/**
 * Fetch group participant metadata ({ id, phoneNumber, admin, name }) from Evolution API
 * with a short in-memory cache to avoid redundant lookups on rapid bursts.
 */
export async function fetchGroupParticipants(groupJid, { forceRefresh = false } = {}) {
  const baseUrl = process.env.HERALD_API_URL?.trim();
  const apiKey = process.env.HERALD_API_KEY?.trim();
  const instance = process.env.HERALD_INSTANCE_NAME || 'pt-herald';
  if (!apiKey || !baseUrl || !groupJid) return [];

  const now = Date.now();
  const cached = groupParticipantsCache.get(groupJid);
  if (!forceRefresh && cached && now < cached.expiresAt) {
    return cached.participants;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${cleanBase}/group/participants/${instance}?groupJid=${encodeURIComponent(groupJid)}`,
      { headers: { apikey: apiKey }, signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return cached?.participants || [];
    const data = await res.json();
    const participants = Array.isArray(data?.participants) ? data.participants : [];
    groupParticipantsCache.set(groupJid, {
      participants,
      expiresAt: Date.now() + GROUP_PARTICIPANTS_TTL_MS
    });
    return participants;
  } catch {
    clearTimeout(timeout);
    return cached?.participants || [];
  }
}

/**
 * Fetch real group participant JIDs (including @lid and @s.whatsapp.net) from Evolution API
 * so group-wide mentions actually ping every member on WhatsApp.
 */
async function fetchGroupParticipantJids(groupJid) {
  const participants = await fetchGroupParticipants(groupJid);
  return participants.map((p) => p?.id).filter(Boolean);
}

/**
 * Resolve a raw Evolution API / Baileys participant entry (string JID, `@lid`, or object)
 * into a clean Nigerian phone number and full WhatsApp mention JIDs.
 * Automatically resolves `@lid` entries via Evolution API's `/group/participants` endpoint
 * (with a cache-bust retry for freshly joined members).
 */
export async function resolveParticipantIdentity(rawParticipant, groupJid = null) {
  if (!rawParticipant) {
    return { phone: null, phoneJid: null, lidJid: null, mentionJids: [], isLidOnly: false };
  }

  let candidatePhoneJid = null;
  let lidJid = null;

  const inspectValue = (val, depth = 0) => {
    if (!val || depth > 2) return;
    if (typeof val === 'object') {
      inspectValue(val.phoneNumber, depth + 1);
      inspectValue(val.jid, depth + 1);
      inspectValue(val.id, depth + 1);
      inspectValue(val.lid, depth + 1);
      return;
    }
    if (typeof val !== 'string') return;
    const trimmed = val.trim();
    if (!trimmed || trimmed === '[object Object]') return;
    if (trimmed.endsWith('@lid')) {
      lidJid = lidJid || trimmed;
    } else if (trimmed.endsWith('@s.whatsapp.net')) {
      candidatePhoneJid = candidatePhoneJid || trimmed;
    } else if (!trimmed.includes('@')) {
      const formatted = formatNigerianPhone(trimmed);
      if (formatted && formatted.length >= 10) {
        candidatePhoneJid = candidatePhoneJid || `${formatted}@s.whatsapp.net`;
      }
    }
  };

  inspectValue(rawParticipant);

  // If we only have a @lid and know the group, look up the real phoneNumber from Evolution API
  if (!candidatePhoneJid && lidJid && groupJid) {
    let participants = await fetchGroupParticipants(groupJid, { forceRefresh: false });
    let match = participants.find((p) => p?.id === lidJid || p?.lid === lidJid);
    if (!match) {
      // Member may have just joined — force refresh once
      participants = await fetchGroupParticipants(groupJid, { forceRefresh: true });
      match = participants.find((p) => p?.id === lidJid || p?.lid === lidJid);
    }
    if (match?.phoneNumber) {
      inspectValue(match.phoneNumber);
    }
  } else if (candidatePhoneJid && !lidJid && groupJid) {
    // Opportunistically attach cached @lid without extra network traffic
    const cached = groupParticipantsCache.get(groupJid);
    if (cached?.participants?.length) {
      const match = cached.participants.find((p) => p?.phoneNumber === candidatePhoneJid);
      if (match?.id && match.id.endsWith('@lid')) {
        lidJid = match.id;
      }
    }
  }

  const phone = candidatePhoneJid
    ? formatNigerianPhone(candidatePhoneJid.replace(/@.*$/, ''))
    : (lidJid ? lidJid.replace(/@.*$/, '').replace(/\D/g, '') : null);

  const normalizedPhoneJid = candidatePhoneJid
    ? `${formatNigerianPhone(candidatePhoneJid.replace(/@.*$/, ''))}@s.whatsapp.net`
    : null;

  const isLidOnly = Boolean(!normalizedPhoneJid && lidJid);
  const mentionJids = [...new Set([normalizedPhoneJid, lidJid].filter(Boolean))];

  return {
    phone,
    phoneJid: normalizedPhoneJid,
    lidJid,
    mentionJids,
    isLidOnly
  };
}

/**
 * Send a public broadcast to the Paper Thoughts WhatsApp Community Group.
 * Invariant: Tags everyone by default (`mentionsEveryOne = true`) using real group
 * participant JIDs + Evolution flag, with presence delay (1200ms).
 */
export async function sendHeraldGroupBroadcast({ text, mentions = [], mentionsEveryOne = true, idempotencyKey = null, ritualType = 'general', targetGroupJid = null }) {
  const groupJid = targetGroupJid || process.env.HERALD_GROUP_JID || '120363430362177971@g.us';
  if (!groupJid) {
    console.warn('Skipping Vox group broadcast: HERALD_GROUP_JID is not configured');
    return null;
  }

  if (idempotencyKey) {
    const isNew = await claimIdempotencyKey(idempotencyKey, {
      channelType: 'public_group',
      recipient: groupJid,
      ritualType
    });
    if (!isNew) {
      console.log(`[Vox] Idempotency key [${idempotencyKey}] already dispatched. Skipping.`);
      return { skipped: true, idempotencyKey };
    }
  }

  try {
    const explicitMentions = (mentions || [])
      .map(normalizeMentionJid)
      .filter(Boolean);

    const groupParticipantJids = mentionsEveryOne
      ? await fetchGroupParticipantJids(groupJid)
      : [];

    const combinedMentions = [...new Set([...explicitMentions, ...groupParticipantJids])];

    const payload = {
      number: groupJid,
      text: text,
      delay: 0,
      linkPreview: true,
      mentionsEveryOne: Boolean(mentionsEveryOne)
    };

    if (combinedMentions.length > 0) {
      payload.mentioned = combinedMentions;
    }

    const result = await callEvolutionApi('sendText', payload);
    return result;
  } catch (err) {
    if (idempotencyKey) {
      await markDispatchError(idempotencyKey, err.message);
    }
    return null;
  }
}

/**
 * Send operational alerts to the PT: Community Management moderators WhatsApp group.
 */
export async function sendVoxModGroupAlert({ text, idempotencyKey = null, ritualType = 'mod_ops', mentionsEveryOne = true }) {
  const modGroupJid = process.env.VOX_MOD_GROUP_JID || process.env.HERALD_MOD_GROUP_JID || '120363428935640738@g.us';
  return sendHeraldGroupBroadcast({
    text,
    mentionsEveryOne,
    idempotencyKey,
    ritualType,
    targetGroupJid: modGroupJid
  });
}

export async function sendHeraldPrivateReply({ phone, text }) {
  const formattedPhone = formatNigerianPhone(phone);
  if (!formattedPhone) {
    console.warn(`[Herald] Cannot send private reply: invalid phone [${phone}]`);
    return null;
  }

  try {
    return await callEvolutionApi('sendText', {
      number: `${formattedPhone}@s.whatsapp.net`,
      text,
      delay: 0,
      linkPreview: true
    });
  } catch (err) {
    console.error(`[Herald Private Reply] Failed for [${formattedPhone}]:`, err.message);
    return null;
  }
}

/**
 * Send an emoji reaction to a specific message
 */
export async function sendHeraldReaction({ remoteJid, messageId, fromMe = false, reaction = '🕯️' }) {
  try {
    const payload = {
      key: {
        remoteJid,
        fromMe,
        id: messageId
      },
      reaction
    };
    return await callEvolutionApi('sendReaction', payload);
  } catch (err) {
    console.error('[Herald Reaction] Failed to send reaction:', err.message);
    return null;
  }
}

/**
 * Send a contextual reply quoting an existing message
 */
export async function sendHeraldReply({ to, text, quotedKey = null, quotedMessageId = null, mentions = [] }) {
  try {
    const payload = {
      number: to,
      text,
      delay: 0,
      linkPreview: true
    };

    if (quotedKey) {
      payload.quoted = { key: quotedKey };
    } else if (quotedMessageId) {
      payload.quoted = {
        key: {
          id: quotedMessageId,
          remoteJid: to
        }
      };
    }

    if (mentions && mentions.length > 0) {
      payload.mentioned = [...new Set(mentions.map(normalizeMentionJid).filter(Boolean))];
    }

    return await callEvolutionApi('sendText', payload);
  } catch (err) {
    console.error('[Herald Reply] Failed to send reply:', err.message);
    return null;
  }
}

let adminPhonesCache = { list: null, expiresAt: 0 };

/**
 * Fetch all configured & database Admin/Moderator phone numbers (merging env + DB roles).
 * Cached in-memory for 5 minutes to avoid a 4-table JOIN on every incoming message.
 */
export async function getHeraldAdminPhones() {
  const now = Date.now();
  if (adminPhonesCache.list && now < adminPhonesCache.expiresAt) {
    return adminPhonesCache.list;
  }

  const envRaw = process.env.HERALD_ADMIN_PHONES || '2349055433811';
  const envList = envRaw ? envRaw.split(',').map(formatNigerianPhone).filter(Boolean) : [];

  try {
    const rows = await Database.query(`
      SELECT DISTINCT u.whatsapp
      FROM users u
      LEFT JOIN user_permissions up ON up.user_id = u.id
      LEFT JOIN permissions p ON p.id = up.permission_id
      LEFT JOIN crew_members cm ON cm.user_id = u.id
      WHERE u.whatsapp IS NOT NULL
        AND (
          p.permission_key IN ('community_manager', 'manage_chapter_events', 'moderate_submissions')
          OR cm.role IN ('lead', 'admin')
          OR LOWER(u.email) IN ('umorgan2001@gmail.com', 'paperthoughts01@gmail.com')
        )
    `);

    const dbList = rows.map(r => formatNigerianPhone(r.whatsapp)).filter(Boolean);
    const merged = [...new Set([...envList, ...dbList])];
    adminPhonesCache = { list: merged, expiresAt: now + 5 * 60 * 1000 };
    return merged;
  } catch (err) {
    console.error('Failed to fetch admin phones from database:', err);
    return envList;
  }
}
