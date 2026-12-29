import crypto from 'crypto';
import { NextResponse, after } from 'next/server';
import { Database } from '@/lib/db';
import {
  sendHeraldGroupBroadcast,
  sendHeraldReaction,
  sendHeraldReply,
  getHeraldAdminPhones,
  formatNigerianPhone,
  resolveParticipantIdentity,
  claimWebhookMessageId
} from '@/lib/herald';
import {
  getNewMemberGreeting,
  getNewMemberIntroReply,
  getHeraldOracleAnswer
} from '@/lib/heraldLore';
import { buildHeraldOracleContext } from '@/lib/heraldContext';
import {
  handleCommunityUtilityCommand,
  handleModOpsCommand
} from '@/lib/heraldCommands';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_MESSAGE_AGE_SECONDS = 180;
const WELCOME_JOIN_ACTIONS = new Set(['add', 'approve', 'join']);
const JOIN_STUB_TYPES = new Set([27, 32, '27', '32', 'GROUP_PARTICIPANT_ADD', 'GROUP_PARTICIPANT_INVITE']);

/**
 * Rolling 1-row-per-key diagnostic ledger inside herald_dispatches so webhook
 * delivery, auth mismatches, and join payload shapes are always inspectable in DB.
 */
async function recordWebhookDiag(key, recipient, ritualType, summary, ok = true) {
  try {
    await Database.query(`
      INSERT INTO herald_dispatches (idempotency_key, channel_type, recipient, ritual_type, sent_successfully, error_message, created_at)
      VALUES ($1, 'webhook_diag', $2, $3, $4, $5, NOW())
      ON CONFLICT (idempotency_key) DO UPDATE SET
        recipient = EXCLUDED.recipient,
        ritual_type = EXCLUDED.ritual_type,
        sent_successfully = EXCLUDED.sent_successfully,
        error_message = EXCLUDED.error_message,
        created_at = NOW()
    `, [key, String(recipient || 'unknown').slice(0, 100), String(ritualType || 'diag').slice(0, 50), Boolean(ok), String(summary || '').slice(0, 1000)]);
  } catch (err) {
    console.error('[Herald Webhook] Failed to write diagnostic telemetry:', err?.message);
  }
}

async function welcomeGroupEntrants({ participants = [], targetGroupJid }) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const welcomed = [];

  for (const rawParticipant of participants) {
    try {
      const identity = await resolveParticipantIdentity(rawParticipant, targetGroupJid);
      const cleanPhone = identity.phone;
      if (!cleanPhone) continue;

      const idempotencyKey = `welcome_entrant_${cleanPhone}_${targetGroupJid}_${todayIso}`;

      // Skip Gemini generation & DB upsert if this entrant was already welcomed today
      const existingDispatch = await Database.queryOne(
        `SELECT id FROM herald_dispatches WHERE idempotency_key = $1`,
        [idempotencyKey]
      ).catch(() => null);
      if (existingDispatch) continue;

      // Optionally personalize with known PT profile name if they already signed up on the site
      let displayName = null;
      if (!identity.isLidOnly) {
        const knownMember = await Database.queryOne(`
          SELECT full_name, alias FROM users
          WHERE whatsapp = $1 OR whatsapp = $2 OR whatsapp = $3
          LIMIT 1
        `, [cleanPhone, `0${cleanPhone.slice(3)}`, `+${cleanPhone}`]).catch(() => null);
        displayName = knownMember?.full_name || knownMember?.alias || null;
      }

      await Database.query(`
        INSERT INTO herald_newcomers (phone, welcome_sent_at)
        VALUES ($1, NOW())
        ON CONFLICT (phone) DO UPDATE SET welcome_sent_at = NOW()
      `, [cleanPhone]).catch(e => console.error('[Herald Webhook] Error tracking newcomer:', e));

      const greetingText = await getNewMemberGreeting({
        phone: cleanPhone,
        displayName,
        isLidOnly: identity.isLidOnly
      });

      const sendRes = await sendHeraldGroupBroadcast({
        text: greetingText,
        mentions: identity.mentionJids.length > 0 ? identity.mentionJids : [cleanPhone],
        mentionsEveryOne: false,
        idempotencyKey,
        ritualType: 'new_member_welcome',
        targetGroupJid
      });

      welcomed.push({ phone: cleanPhone, sent: Boolean(sendRes) });
    } catch (err) {
      console.error('[Herald Webhook] Error welcoming entrant:', err);
      await recordWebhookDiag(
        'webhook_diag_last_welcome_err',
        targetGroupJid,
        'welcome_error',
        `${err?.message || err} | raw=${JSON.stringify(rawParticipant).slice(0, 300)}`,
        false
      );
    }
  }

  return welcomed;
}

function extractMessageText(msg) {
  if (!msg || !msg.message) return '';
  const m = msg.message;
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  ).trim();
}

function isStaleMessage(msg) {
  const ts = Number(msg?.messageTimestamp);
  if (!ts || Number.isNaN(ts)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return nowSec - ts > MAX_MESSAGE_AGE_SECONDS;
}

async function processSingleInboundMessage(msg, { allowedGroupJids, modGroupJid }) {
  const msgKey = msg.key || {};
  const remoteJid = msgKey.remoteJid || '';
  const isGroup = remoteJid.endsWith('@g.us');
  const isDM = remoteJid.endsWith('@s.whatsapp.net') || remoteJid.endsWith('@lid');
  if (!isGroup && !isDM) return;

  const messageId = msgKey.id;
  const participantJid = isGroup
    ? (msgKey.participantAlt || msgKey.participant || remoteJid)
    : (msgKey.remoteJidAlt || remoteJid);
  const senderIdentity = participantJid.endsWith('@lid')
    ? await resolveParticipantIdentity(participantJid, isGroup ? remoteJid : null)
    : {
        phone: formatNigerianPhone(participantJid.replace(/@.*$/, '')),
        mentionJids: [participantJid]
      };
  const senderPhone = senderIdentity.phone;
  if (!senderPhone) return;

  const text = extractMessageText(msg);
  if (!text) return;

  const pushName = msg.pushName || '';
  const contextInfo = msg.message?.extendedTextMessage?.contextInfo || {};
  const quotedStanzaId = contextInfo.stanzaId;
  const mentionedJids = contextInfo.mentionedJid || [];

  const botPhone = process.env.HERALD_BOT_PHONE || '2347046043294';
  const botLid = process.env.HERALD_BOT_LID || '274715419664399';
  const cleanText = text
    .replace(/@?vox\b/gi, '')
    .replace(/@?panguin\b/gi, '')
    .replace(/@?herald\b/gi, '')
    .replace(new RegExp(`@${botPhone}\\b`, 'g'), '')
    .replace(new RegExp(`@${botLid}\\b`, 'g'), '')
    .trim();
  const lowerText = text.trim().toLowerCase();
  const cleanLower = cleanText.toLowerCase();

  // Fast pre-filter for group messages so casual chatter never hits DB dedup
  const isCommandLike = /^(@\S+\s+)*[\/!]/.test(text.trim());
  const isMentioned =
    mentionedJids.some(jid => jid.includes(botPhone) || jid.includes(botLid) || jid.includes('vox') || jid.includes('panguin') || jid.includes('herald')) ||
    text.includes(`@${botPhone}`) ||
    text.includes(`@${botLid}`);
  const textMentionsBot = /@?(vox|panguin|herald)\b/i.test(text);
  const isHeraldTargeted = isMentioned || textMentionsBot;
  const introCues = /(nightstand|my name is|call me|pen name|i am reading|reading currently|pleased to meet|happy to join|1\.|2\.|3\.)/i;
  const mightBeIntro = isGroup && !isCommandLike && text.length >= 10 && (introCues.test(text) || Boolean(quotedStanzaId));

  let isSenderAdmin = false;
  if (isDM || remoteJid === modGroupJid || (isGroup && !allowedGroupJids.includes(remoteJid))) {
    const adminPhones = await getHeraldAdminPhones();
    isSenderAdmin = adminPhones.includes(senderPhone);
  }

  if (isGroup && !allowedGroupJids.includes(remoteJid) && !isSenderAdmin) {
    return;
  }

  const isActionable =
    isDM ||
    (remoteJid === modGroupJid && isSenderAdmin) ||
    isCommandLike ||
    isHeraldTargeted ||
    mightBeIntro;

  if (!isActionable) return;

  // Atomic DB deduplication before sending any reply
  const isFirstDelivery = await claimWebhookMessageId(messageId, remoteJid);
  if (!isFirstDelivery) {
    console.log(`[Vox Webhook] Duplicate messageId [${messageId}] skipped.`);
    return;
  }

  // Non-blocking activity telemetry
  Database.query(`
    UPDATE users
    SET last_weekly_nudge_at = NOW()
    WHERE whatsapp = $1 OR whatsapp = $2 OR whatsapp = $3
  `, [senderPhone, `0${senderPhone.slice(3)}`, `+${senderPhone}`]).catch(() => {});

  // Branch A: Direct Messages (1-on-1 private chat)
  if (isDM) {
    const handledMemberCmd = await handleCommunityUtilityCommand({
      cleanLower, cleanText, isGroup: false, remoteJid, msgKey, messageId, senderPhone
    });
    if (handledMemberCmd) return;

    if (!isSenderAdmin) {
      await sendHeraldReply({
        to: remoteJid,
        text: `🕯️ Peace be with you, fellow pilgrim! Here in DM you can run */me* for your Sanctuary Passport, */prompt*, */reviews*, */botm*, */store <title>*, or */events* — or send */commands* to see everything. 📖`,
        quotedKey: msgKey
      });
      return;
    }

    const handledModDm = await handleModOpsCommand({
      rawText: text,
      cleanLower: lowerText,
      remoteJid,
      msgKey,
      messageId
    });
    if (handledModDm) return;

    await sendHeraldReply({
      to: remoteJid,
      text: `Command not recognized. Send *help* for Warden Grimoire or */commands* for member shortcuts. 📖`,
      quotedKey: msgKey
    });
    return;
  }

  // Branch B: Group Chats (@g.us)
  if (remoteJid === modGroupJid && isSenderAdmin) {
    const handledGroupMod = await handleModOpsCommand({
      rawText: text,
      cleanLower,
      remoteJid,
      msgKey,
      messageId
    });
    if (handledGroupMod) return;
  }

  const handledGroupCmd = await handleCommunityUtilityCommand({
    cleanLower, cleanText, isGroup: true, remoteJid, msgKey, messageId, senderPhone
  });
  if (handledGroupCmd) return;

  if (mightBeIntro) {
    const pendingNewcomer = await Database.queryOne(`
      SELECT phone FROM herald_newcomers
      WHERE phone = $1 AND introduced_at IS NULL
    `, [senderPhone]).catch(() => null);

    if (pendingNewcomer || (quotedStanzaId && text.length > 20 && introCues.test(text))) {
      sendHeraldReaction({ remoteJid, messageId, reaction: '🕯️' }).catch(() => {});
      const replyText = await getNewMemberIntroReply({
        senderName: pushName ? pushName : `@${senderPhone}`,
        phone: senderPhone,
        introText: text
      });
      await sendHeraldReply({
        to: remoteJid,
        text: replyText,
        quotedKey: msgKey,
        mentions: senderIdentity.mentionJids?.length ? senderIdentity.mentionJids : [senderPhone]
      });
      await Database.query(`
        UPDATE herald_newcomers
        SET introduced_at = NOW(), intro_message_id = $1, push_name = $2
        WHERE phone = $3
      `, [messageId, pushName, senderPhone]).catch(e => console.error('Error marking newcomer intro:', e));
      return;
    }
  }

  if (isHeraldTargeted) {
    const queryLower = cleanLower || lowerText;

    if (/(prompt|promtp|spark|topic|assignment)/i.test(queryLower) && !/(book|store|price|townhall|meet|review|critique)/i.test(queryLower)) {
      await handleCommunityUtilityCommand({ cleanLower: '/prompt', cleanText: '/prompt', isGroup: true, remoteJid, msgKey, messageId, senderPhone });
      return;
    }
    if (/(townhall|meet|gathering|thursday|salon|upcoming event|next event|when is)/i.test(queryLower)) {
      await handleCommunityUtilityCommand({ cleanLower: '/events', cleanText: '/events', isGroup: true, remoteJid, msgKey, messageId, senderPhone });
      return;
    }
    if (/(what.*book of the month|current botm|this month.*book|botm|what are we reading)/i.test(queryLower)) {
      await handleCommunityUtilityCommand({ cleanLower: '/botm', cleanText: '/botm', isGroup: true, remoteJid, msgKey, messageId, senderPhone });
      return;
    }
    if (/(how many leaves|my leaves|my streak|my tokens|my status|check my stats)/i.test(queryLower)) {
      await handleCommunityUtilityCommand({ cleanLower: '/me', cleanText: '/me', isGroup: true, remoteJid, msgKey, messageId, senderPhone });
      return;
    }

    sendHeraldReaction({ remoteJid, messageId, reaction: '✨' }).catch(() => {});
    const clubContext = await buildHeraldOracleContext(cleanText);
    const oracleAnswer = await getHeraldOracleAnswer(cleanText || text, pushName || 'Kindred Pilgrim', clubContext);
    await sendHeraldReply({ to: remoteJid, text: oracleAnswer, quotedKey: msgKey });
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    status: 'healthy',
    bot: 'Vox',
    vox: 'Vox (Paper Thoughts Sanctuary Companion) is active and vigilant 🕯️'
  });
}

export async function POST(request) {
  try {
    const authHeader = request.headers.get('apikey') || request.headers.get('authorization');
    const secret = process.env.HERALD_API_KEY?.trim();
    const expectedInstance = process.env.HERALD_INSTANCE_NAME || 'pt-herald';

    if (!secret) {
      console.error('[Herald Webhook] HERALD_API_KEY is not configured; rejecting webhook.');
      return NextResponse.json({ success: false, error: 'Webhook authentication not configured' }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const headerKey = authHeader ? authHeader.replace(/^Bearer\s+/i, '').trim() : null;
    const providedKey = headerKey || (typeof body?.apikey === 'string' ? body.apikey.trim() : null);

    const a = Buffer.from(providedKey || '');
    const b = Buffer.from(secret);
    const keyValid = Boolean(providedKey) && a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!keyValid) {
      await recordWebhookDiag(
        'webhook_diag_last_auth_fail',
        body?.instance || 'unknown',
        body?.event || body?.type || 'auth_fail',
        `headerKeyLen=${headerKey ? headerKey.length : 0} bodyKeyLen=${typeof body?.apikey === 'string' ? body.apikey.length : 0} hasAuthHeader=${Boolean(authHeader)}`,
        false
      );
      return NextResponse.json({ success: false, error: 'Unauthorized webhook' }, { status: 401 });
    }
    if (body?.instance && body.instance !== expectedInstance) {
      return NextResponse.json({ success: false, error: 'Instance mismatch' }, { status: 401 });
    }

    const event = (body.event || body.type || '').toLowerCase().replace(/_/g, '.');
    const rawData = body.data || body;

    // Record lightweight heartbeat on every authenticated webhook (1 upserted row via after())
    after(() =>
      recordWebhookDiag(
        'webhook_diag_last_event',
        rawData?.id || rawData?.key?.remoteJid || body?.sender || 'evolution',
        event || 'unknown',
        `keys=${Object.keys(rawData || {}).slice(0, 8).join(',')}`,
        true
      )
    );

    const primaryGroupJid = process.env.HERALD_GROUP_JID || '120363430362177971@g.us';
    const testGroupJids = (process.env.HERALD_TEST_GROUP_JIDS || '120363428935640738@g.us')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const allowedGroupJids = [primaryGroupJid, ...testGroupJids];
    const modGroupJid = process.env.VOX_MOD_GROUP_JID || process.env.HERALD_MOD_GROUP_JID || '120363428935640738@g.us';

    // 1. Group Participant Join Event
    if (
      event === 'group-participants.update' ||
      event === 'group.participants.update' ||
      event.includes('group-participants') ||
      event.includes('group.participants')
    ) {
      const action = String(rawData.action || '').toLowerCase();
      const rawParticipants = Array.isArray(rawData.participantsData) && rawData.participantsData.length > 0
        ? rawData.participantsData
        : (Array.isArray(rawData.participants) ? rawData.participants : []);
      const remoteJid = rawData.id || rawData.remoteJid || rawData.groupJid || body.remoteJid || '';
      const targetGroupJid = remoteJid || primaryGroupJid;

      await recordWebhookDiag(
        'webhook_diag_last_join_event',
        remoteJid || 'none',
        `join:${action || 'empty'}`,
        `count=${rawParticipants.length} allowed=${!remoteJid || allowedGroupJids.includes(remoteJid)} sample=${JSON.stringify(rawParticipants[0] || null).slice(0, 250)}`,
        true
      );

      if (remoteJid && !allowedGroupJids.includes(remoteJid)) {
        return NextResponse.json({ success: true, processed: false, reason: 'group_jid_mismatch' });
      }

      if (WELCOME_JOIN_ACTIONS.has(action) && rawParticipants.length > 0) {
        const welcomed = await welcomeGroupEntrants({
          participants: rawParticipants,
          targetGroupJid
        });
        return NextResponse.json({ success: true, processed: true, welcomed: welcomed.length });
      }
      return NextResponse.json({ success: true, processed: true, action });
    }

    // 2. Incoming Messages Event (MESSAGES_UPSERT)
    if (event === 'messages.upsert' || event.includes('messages.upsert')) {
      const messages = Array.isArray(rawData)
        ? rawData
        : (Array.isArray(rawData?.messages) ? rawData.messages : [rawData]);

      // Catch Baileys v7 group join stub messages (e.g. joinApprovalMode approvals)
      for (const msg of messages) {
        const stubType = msg?.messageStubType;
        const stubGroupJid = msg?.key?.remoteJid || '';
        const stubParams = Array.isArray(msg?.messageStubParameters) ? msg.messageStubParameters : [];
        if (
          stubType !== undefined &&
          JOIN_STUB_TYPES.has(stubType) &&
          stubGroupJid.endsWith('@g.us') &&
          allowedGroupJids.includes(stubGroupJid) &&
          stubParams.length > 0
        ) {
          await recordWebhookDiag(
            'webhook_diag_last_join_event',
            stubGroupJid,
            `stub:${stubType}`,
            `count=${stubParams.length} sample=${JSON.stringify(stubParams[0] || null).slice(0, 250)}`,
            true
          );
          await welcomeGroupEntrants({
            participants: stubParams,
            targetGroupJid: stubGroupJid
          });
        }
      }

      const freshMessages = messages.filter(msg => !msg?.key?.fromMe && !isStaleMessage(msg));

      if (freshMessages.length > 0) {
        after(async () => {
          await Promise.allSettled(
            freshMessages.map(msg =>
              processSingleInboundMessage(msg, { allowedGroupJids, modGroupJid }).catch(err => {
                console.error('[Vox Webhook] Error in inbound message handler:', err);
              })
            )
          );
        });
      }
    }

    return NextResponse.json({ success: true, processed: true });
  } catch (err) {
    console.error('[Herald Webhook] Error processing event:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
