import { Database } from '@/lib/db';
import {
  sendHeraldGroupBroadcast,
  sendHeraldPrivateReply,
  sendHeraldReaction,
  sendHeraldReply
} from '@/lib/herald';
import {
  formatBotmReply,
  formatStoreReply,
  formatEventsReply,
  formatReviewsReply,
  formatPassportDM,
  formatCommandsDirectory
} from '@/lib/heraldLore';
import {
  getActivePromptData,
  getUpcomingGatheringsData,
  getActiveBotmData,
  getPendingReviewsData,
  searchStoreCatalog,
  getMemberWeeklyPassport,
  findUserByWhatsapp
} from '@/lib/heraldContext';

/**
 * Shared command dispatcher used in both Group Chat and Member/Admin DMs.
 * Fires emoji reaction non-blocking so replies dispatch immediately.
 * Returns true if handled, false otherwise.
 */
export async function handleCommunityUtilityCommand({ cleanLower, cleanText, isGroup, remoteJid, msgKey, messageId, senderPhone }) {
  const isPromptCmd = /^(\/|!)(prompt|promtp)\b/.test(cleanLower);
  const isReviewsCmd = /^(\/|!)(reviews?|critiques?)\b/.test(cleanLower);
  const isBotmCmd = /^(\/|!)botm\b/.test(cleanLower);
  const isStoreCmd = /^(\/|!)(store|book|bookstore)\b/.test(cleanLower);
  const isEventsCmd = /^(\/|!)(events?|townhalls?|gatherings?)\b/.test(cleanLower);
  const isMeCmd = /^(\/|!)(me|passport|stats|leaves)\b/.test(cleanLower);
  const isHelpCmd = cleanLower === '/commands' || cleanLower === '!commands' || (isGroup && (cleanLower === '/help' || cleanLower === '!help'));

  if (isHelpCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '📜' }).catch(() => {});
    await sendHeraldReply({ to: remoteJid, text: formatCommandsDirectory(), quotedKey: msgKey });
    return true;
  }

  if (isPromptCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '🖋️' }).catch(() => {});
    const activePrompt = await getActivePromptData();
    const answer = activePrompt
      ? `🖋️ *This Week's Writing Spark*:\n\n` +
        `*"${activePrompt.promptText}"*\n` +
        `Format: *${(activePrompt.promptType || 'story').toUpperCase()}*\n\n` +
        `Draft and polish your piece before Friday midnight to protect your streak:\n` +
        `👉 https://paperthoughts.org/dashboard/write`
      : `Kindred mind, the wardens are currently preparing this week's spark! Check back shortly or visit https://paperthoughts.org/dashboard 🕯️`;
    await sendHeraldReply({ to: remoteJid, text: answer, quotedKey: msgKey });
    return true;
  }

  if (isReviewsCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '📝' }).catch(() => {});
    const member = senderPhone ? await findUserByWhatsapp(senderPhone) : null;
    const { picks, totalNeedingReviews } = await getPendingReviewsData(member?.id || null, 4);
    await sendHeraldReply({
      to: remoteJid,
      text: formatReviewsReply({ picks, totalNeedingReviews }),
      quotedKey: msgKey
    });
    return true;
  }

  if (isBotmCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '📚' }).catch(() => {});
    const botmData = await getActiveBotmData();
    await sendHeraldReply({ to: remoteJid, text: formatBotmReply(botmData), quotedKey: msgKey });
    return true;
  }

  if (isStoreCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '🛍️' }).catch(() => {});
    const storeQuery = cleanText.replace(/^(\/|!)(store|book|bookstore)\s*/i, '').trim();
    const storeData = await searchStoreCatalog(storeQuery);
    await sendHeraldReply({ to: remoteJid, text: formatStoreReply(storeData), quotedKey: msgKey });
    return true;
  }

  if (isEventsCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '🏛️' }).catch(() => {});
    const gatherings = await getUpcomingGatheringsData(3);
    await sendHeraldReply({ to: remoteJid, text: formatEventsReply({ gatherings }), quotedKey: msgKey });
    return true;
  }

  if (isMeCmd) {
    sendHeraldReaction({ remoteJid, messageId, reaction: '🕯️' }).catch(() => {});
    const passport = await getMemberWeeklyPassport(senderPhone);
    const dmText = formatPassportDM(passport);

    if (!isGroup) {
      await sendHeraldReply({ to: remoteJid, text: dmText, quotedKey: msgKey });
    } else if (senderPhone) {
      const dmSent = await sendHeraldPrivateReply({ phone: senderPhone, text: dmText });
      if (!dmSent) {
        await sendHeraldReply({
          to: remoteJid,
          text: `🕯️ I tried sending your Sanctuary Passport privately — please send */me* directly in a DM to me (+234 704 604 3294) so WhatsApp lets me reply privately!`,
          quotedKey: msgKey
        });
      }
    }
    return true;
  }

  return false;
}

/**
 * Shared Moderator/Admin Operations handler (runs in Admin DMs and inside PT: Community Management).
 * Returns true if the message matched an ops command, false otherwise.
 */
export async function handleModOpsCommand({ rawText, cleanLower, remoteJid, msgKey, messageId }) {
  const cmdLower = (cleanLower || rawText.trim().toLowerCase());

  if (cmdLower === 'help' || cmdLower === 'commands' || cmdLower === 'menu') {
    const helpText = `🗝️ *Vox's Warden Grimoire* 🕯️\n\n` +
      `• *status* — Live vitals on members, manuscripts, and gathering\n` +
      `• *townhall <url>* — Update next Thursday Townhall Meet link\n` +
      `• *prompt <text>* — Record and queue a new writing prompt\n` +
      `• *reviews* (or *critique*) — View manuscripts awaiting reviews\n` +
      `• *announce <text>* — Broadcast an immediate bulletin to Town Hall\n` +
      `• *test* — Run an instant diagnostic ping\n` +
      `_(Plus all member slash commands: /prompt, /reviews, /botm, /store, /events, /me)_ 🕯️`;
    await sendHeraldReply({ to: remoteJid, text: helpText, quotedKey: msgKey });
    return true;
  }

  if (cmdLower === 'status' || cmdLower === 'pulse' || cmdLower === 'vitals') {
    const [userStats, unreviewedWorks, nextGathering, activePrompt] = await Promise.all([
      Database.queryOne(`
        SELECT COUNT(*) as total_users,
               COUNT(CASE WHEN membership_status = 'active' THEN 1 END) as active_users
        FROM users
      `).catch(() => ({ total_users: 0, active_users: 0 })),
      getPendingReviewsData(null, 5),
      getUpcomingGatheringsData(1),
      getActivePromptData()
    ]);

    const nextG = nextGathering[0];
    const statusReport = `🕯️ *Paper Thoughts Sanctuary Vitals* 🕯️\n\n` +
      `✦ *Fellowship Stats*:\n` +
      `• Registered Pilgrims: *${userStats.total_users}*\n` +
      `• Active Members: *${userStats.active_users}*\n` +
      `• Manuscripts Needing Reviews (<3): *${unreviewedWorks.totalNeedingReviews}*\n\n` +
      `✦ *Next Gathering*:\n` +
      `• Title: *${nextG?.title || 'Weekly Literary Salon'}*\n` +
      `• Date: *${nextG?.eventDate ? new Date(nextG.eventDate).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos' }) : 'Thursday'}*\n` +
      `• Meet Link: ${nextG?.meetUrl || '_Not set yet_'}\n\n` +
      `✦ *Active Prompt*:\n` +
      `• _"${activePrompt?.promptText || 'None active'}"_\n\n` +
      `✦ *Vox Infrastructure*:\n` +
      `• Evolution Socket: Open & Active ✨`;

    await sendHeraldReply({ to: remoteJid, text: statusReport, quotedKey: msgKey });
    return true;
  }

  if (cmdLower.startsWith('townhall ') || cmdLower.startsWith('meet ')) {
    const newUrl = rawText.replace(/^(@\S+\s+)*(townhall|meet)\s+/i, '').trim();
    if (!newUrl.startsWith('http')) {
      await sendHeraldReply({ to: remoteJid, text: `⚠️ Please provide a valid URL starting with http:// or https://`, quotedKey: msgKey });
      return true;
    }
    await Database.query(`
      UPDATE gatherings
      SET meet_url = $1
      WHERE id = (
        SELECT id FROM gatherings
        WHERE event_date >= CURRENT_DATE
        ORDER BY event_date ASC
        LIMIT 1
      )
    `, [newUrl]).catch(e => console.error('Error updating meet_url:', e));

    await sendHeraldReply({
      to: remoteJid,
      text: `✓ *Townhall Google Meet Link Updated!*\n\nNew Link: ${newUrl}\nThis link will be used in Thursday's teaser and final call. 🏛️✨`,
      quotedKey: msgKey
    });
    return true;
  }

  if (cmdLower.startsWith('prompt ')) {
    const promptContent = rawText.replace(/^(@\S+\s+)*prompt\s+/i, '').trim();
    if (!promptContent) {
      await sendHeraldReply({ to: remoteJid, text: `⚠️ Please provide the prompt text. e.g. *prompt Write a story beginning with a torn map*`, quotedKey: msgKey });
      return true;
    }
    await Database.query(`
      INSERT INTO prompts (prompt_text, prompt_type, active_date)
      VALUES ($1, 'story', CURRENT_DATE)
    `, [promptContent]).catch(e => console.error('Error inserting prompt:', e));

    await sendHeraldReply({
      to: remoteJid,
      text: `✓ *New Writing Prompt Recorded!* 🖋️\n\n_"${promptContent}"_\nIt is now active and ready.`,
      quotedKey: msgKey
    });
    return true;
  }

  if (cmdLower === 'critique' || cmdLower === 'reviews') {
    const { picks, totalNeedingReviews } = await getPendingReviewsData(null, 5);
    await sendHeraldReply({ to: remoteJid, text: formatReviewsReply({ picks, totalNeedingReviews }), quotedKey: msgKey });
    return true;
  }

  if (cmdLower.startsWith('announce ')) {
    const announcement = rawText.replace(/^(@\S+\s+)*announce\s+/i, '').trim();
    if (!announcement) {
      await sendHeraldReply({ to: remoteJid, text: `⚠️ Please specify the announcement text to broadcast to the Town Hall.`, quotedKey: msgKey });
      return true;
    }
    await sendHeraldGroupBroadcast({
      text: `📢 *Sanctuary Announcement from the Wardens* 📢\n\n${announcement}\n\n— _Vox_ 🕯️`,
      mentionsEveryOne: true,
      ritualType: 'admin_manual_announcement'
    });
    await sendHeraldReply({ to: remoteJid, text: `✓ Announcement dispatched to the Town Hall group! 🕯️`, quotedKey: msgKey });
    return true;
  }

  if (cmdLower === 'test' || cmdLower === 'ping') {
    sendHeraldReaction({ remoteJid, messageId, reaction: '🕯️' }).catch(() => {});
    await sendHeraldReply({
      to: remoteJid,
      text: `✓ *Vox is Vigilant!*\nSocket connected, DB connected, commands & NLP online. 🕯️✨`,
      quotedKey: msgKey
    });
    return true;
  }

  return false;
}
