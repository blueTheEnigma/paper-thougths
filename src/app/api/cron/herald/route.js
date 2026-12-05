import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { isCronAuthorized } from '@/lib/cronAuth';
import { 
  sendHeraldGroupBroadcast, 
  sendVoxModGroupAlert,
  formatNigerianPhone 
} from '@/lib/herald';
import { 
  getBirthdayToast, 
  getTownhallAlert, 
  getThursdayGeneralTownhallReminder,
  getPromptDrop, 
  getFridayCritiqueAlert,
  getWednesdayNudge,
  getSaturdayBotmNudge,
  isPlaceholderMeetUrl
} from '@/lib/heraldLore';

export const dynamic = 'force-dynamic';

/**
 * Paper Thoughts Unified Herald Scheduler
 * Invariant: All broadcasts are strictly protected by database idempotency keys.
 */
export async function GET(request) {
  return handleCron(request);
}

export async function POST(request) {
  return handleCron(request);
}

async function handleCron(request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const isDryRun = searchParams.get('dryRun') === 'true';

  const now = new Date();
  // WAT (West Africa Time) is UTC+1 year-round (no DST)
  const watDate = new Date(now.getTime() + 1 * 60 * 60 * 1000);
  const watHour = watDate.getUTCHours();
  const currentDay = watDate.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 4 = Thu, 5 = Fri, 6 = Sat
  const todayStr = watDate.toISOString().slice(0, 10);
  const watMonth = watDate.getUTCMonth() + 1;
  const watDay = watDate.getUTCDate();

  const tomorrow = new Date(watDate.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const tomorrowMonth = tomorrow.getUTCMonth() + 1;
  const tomorrowDay = tomorrow.getUTCDate();
  const yearMonthStr = todayStr.slice(0, 7);

  const dispatchesExecuted = [];

  try {
    // ──────────────────────────────────────────────────────────────────────────
    // 1. Midnight Birthday Toast (Daily, WAT 00:00 - 02:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (watHour >= 0 && watHour < 2) {
      const birthdayUsers = await Database.query(`
        SELECT id, full_name as "fullName", alias, reader_archetype as "readerArchetype", whatsapp
        FROM users
        WHERE birthday IS NOT NULL
          AND EXTRACT(MONTH FROM birthday) = $1
          AND EXTRACT(DAY FROM birthday) = $2
          AND membership_status != 'evicted'
      `, [watMonth, watDay]);

      for (const u of birthdayUsers) {
        const idempotencyKey = `birthday_user_${u.id}_${todayStr}`;
        const toastText = await getBirthdayToast({
          fullName: u.fullName,
          alias: u.alias,
          readerArchetype: u.readerArchetype
        });

        const cleanPhone = formatNigerianPhone(u.whatsapp);
        const mentions = cleanPhone ? [cleanPhone] : [];

        if (!isDryRun) {
          await sendHeraldGroupBroadcast({
            text: toastText,
            mentions,
            idempotencyKey,
            ritualType: 'birthday_toast'
          });
        }
        dispatchesExecuted.push({ ritual: 'birthday_toast', user: u.fullName, idempotencyKey });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. 10:00 AM Daily Mod Group Birthday 24h Ping (WAT 10:00 - 14:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (watHour >= 10 && watHour < 14) {
      const tomorrowBirthdays = await Database.query(`
        SELECT id, full_name as "fullName", alias, whatsapp
        FROM users
        WHERE birthday IS NOT NULL
          AND EXTRACT(MONTH FROM birthday) = $1
          AND EXTRACT(DAY FROM birthday) = $2
          AND membership_status != 'evicted'
      `, [tomorrowMonth, tomorrowDay]);

      if (tomorrowBirthdays.length > 0) {
        const namesList = tomorrowBirthdays.map((u) => `• *${u.fullName}*${u.alias ? ` (@${u.alias})` : ''}`).join('\n');
        const idempotencyKey = `mod_birthday_24h_${tomorrowStr}`;
        const alertText = `🎂 *Heads-Up Team! Tomorrow's Birthday (${tomorrowStr})*\n\n` +
          `${namesList}\n\n` +
          `Please get any birthday graphics or warm tributes ready so we make them feel truly celebrated in the Town Hall tomorrow! 🕯️✨`;

        if (!isDryRun) {
          await sendVoxModGroupAlert({
            text: alertText,
            idempotencyKey,
            ritualType: 'mod_birthday_24h',
            mentionsEveryOne: true
          });
        }
        dispatchesExecuted.push({ ritual: 'mod_birthday_24h', count: tomorrowBirthdays.length, idempotencyKey });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Sunday 6:00 PM Weekly Digest: Next 7 Days Birthdays + Ops Check (WAT 18:00 - 21:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 0 && watHour >= 18 && watHour < 21) {
      const next7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(watDate.getTime() + (i + 1) * 24 * 60 * 60 * 1000);
        return {
          month: d.getUTCMonth() + 1,
          day: d.getUTCDate(),
          label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
        };
      });

      const allBirthdayUsers = await Database.query(`
        SELECT full_name as "fullName",
               EXTRACT(MONTH FROM birthday)::int as "bMonth",
               EXTRACT(DAY FROM birthday)::int as "bDay"
        FROM users
        WHERE birthday IS NOT NULL
          AND membership_status != 'evicted'
      `).catch(() => []);

      const weeklyBirthdays = [];
      for (const slot of next7Days) {
        for (const u of allBirthdayUsers) {
          if (u.bMonth === slot.month && u.bDay === slot.day) {
            weeklyBirthdays.push(`• *${slot.label}* — ${u.fullName}`);
          }
        }
      }

      const birthdaySection = weeklyBirthdays.length > 0
        ? `🎂 *Birthdays Coming Up This Week:*\n${weeklyBirthdays.join('\n')}\n_Let's prep graphics early so no celebrant is missed!_\n\n`
        : `🎂 *Birthdays This Week:* None listed over the next 7 days.\n\n`;

      const idempotencyKey = `mod_sunday_digest_${todayStr}`;
      const digestText = `🕯️ *Sunday Ops & Birthday Digest (${todayStr})* 🕯️\n\n` +
        birthdaySection +
        `📋 *Quick Weekly Prep:*\n` +
        `1. Confirm this Thursday's Townhall Google Meet link is set (you can update it right here with *townhall <url>*).\n` +
        `2. Double-check this week's writing prompt is ready for Monday morning.\n\n` +
        `Thank you all for keeping Paper Thoughts warm and welcoming! ✨`;

      if (!isDryRun) {
        await sendVoxModGroupAlert({
          text: digestText,
          idempotencyKey,
          ritualType: 'mod_sunday_digest',
          mentionsEveryOne: true
        });
      }
      dispatchesExecuted.push({ ritual: 'mod_sunday_digest', birthdays: weeklyBirthdays.length, idempotencyKey });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 3b. Missing Thursday Meet Link < 24h Alert (Wed 12 PM+ & Thu Morning WAT)
    // ──────────────────────────────────────────────────────────────────────────
    if ((currentDay === 3 && watHour >= 12) || (currentDay === 4 && watHour < 14)) {
      const daysToThursday = currentDay === 3 ? 1 : 0;
      const thursdayStr = new Date(watDate.getTime() + daysToThursday * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const thuGathering = await Database.queryOne(`
        SELECT id, title, meet_url as "meetUrl"
        FROM gatherings
        WHERE event_date = $1 AND status = 'published'
        ORDER BY id DESC
        LIMIT 1
      `, [thursdayStr]).catch(() => null);

      if (thuGathering && isPlaceholderMeetUrl(thuGathering.meetUrl)) {
        const meetAlertKey = `mod_missing_meet_${thuGathering.id}_${todayStr}`;
        const meetAlertText = `⚠️ *Missing Townhall Meet Link (<24h)*\n\n` +
          `Our gathering *"${thuGathering.title || 'Weekly Literary Salon'}"* (${thursdayStr} at 8:15 PM WAT) still doesn't have a real Meet link!\n\n` +
          `Drop *townhall https://meet.google.com/...* right here in this chat and I'll lock it in before broadcasts go out. 🏛️`;

        if (!isDryRun) {
          await sendVoxModGroupAlert({
            text: meetAlertText,
            idempotencyKey: meetAlertKey,
            ritualType: 'mod_missing_meet',
            mentionsEveryOne: true
          });
        }
        dispatchesExecuted.push({ ritual: 'mod_missing_meet', gatheringId: thuGathering.id, meetAlertKey });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Monday 8:00 AM Writing Prompt Drop (WAT 08:00 - 12:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 1 && watHour >= 8 && watHour < 12) {
      const activePrompt = await Database.queryOne(`
        SELECT id, prompt_text as "promptText", prompt_type as "promptType"
        FROM prompts
        WHERE active_date <= $1
        ORDER BY active_date DESC, id DESC
        LIMIT 1
      `, [todayStr]);

      if (activePrompt) {
        const idempotencyKey = `prompt_drop_${activePrompt.id}_${todayStr}`;
        const promptText = getPromptDrop({
          promptText: activePrompt.promptText,
          promptType: activePrompt.promptType
        });

        if (!isDryRun) {
          await sendHeraldGroupBroadcast({
            text: promptText,
            idempotencyKey,
            ritualType: 'prompt_drop'
          });
        }
        dispatchesExecuted.push({ ritual: 'prompt_drop', promptId: activePrompt.id, idempotencyKey });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4b. Wednesday 10:00 AM Mid-Week Draft Nudge (WAT 10:00 - 14:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 3 && watHour >= 10 && watHour < 14) {
      const activePrompt = await Database.queryOne(`
        SELECT prompt_text as "promptText"
        FROM prompts
        WHERE active_date <= $1
        ORDER BY active_date DESC, id DESC
        LIMIT 1
      `, [todayStr]);

      const wedKey = `wednesday_draft_nudge_${todayStr}`;
      const wedText = getWednesdayNudge({ promptText: activePrompt?.promptText });
      if (!isDryRun) {
        await sendHeraldGroupBroadcast({ text: wedText, idempotencyKey: wedKey, ritualType: 'wednesday_nudge' });
      }
      dispatchesExecuted.push({ ritual: 'wednesday_nudge', wedKey });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 4c. Saturday 10:00 AM BOTM & Early-Bird Critique Lounge (WAT 10:00 - 14:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 6 && watHour >= 10 && watHour < 14) {
      const activeBotm = await Database.queryOne(`
        SELECT title, author, teaser
        FROM book_of_the_month
        WHERE active = TRUE
        ORDER BY created_at DESC, id DESC
        LIMIT 1
      `);

      const satKey = `saturday_botm_lounge_${todayStr}`;
      const satText = getSaturdayBotmNudge({
        bookTitle: activeBotm?.title,
        bookAuthor: activeBotm?.author,
        teaser: activeBotm?.teaser
      });
      if (!isDryRun) {
        await sendHeraldGroupBroadcast({ text: satText, idempotencyKey: satKey, ritualType: 'saturday_botm_lounge' });
      }
      dispatchesExecuted.push({ ritual: 'saturday_botm_lounge', satKey });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Thursday Townhall Gathering Alerts (10:00 AM Teaser & 7:45 PM Final Call)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 4) {
      const isTeaserWindow = watHour >= 10 && watHour < 14;
      const isFinalCallWindow = watHour >= 19 && watHour < 21;

      if (isTeaserWindow || isFinalCallWindow) {
        const todayGathering = await Database.queryOne(`
          SELECT id, title, meet_url as "meetUrl", start_time as "startTime"
          FROM gatherings
          WHERE event_date = $1 AND status = 'published'
          ORDER BY id DESC
          LIMIT 1
        `, [todayStr]);

        if (todayGathering) {
          if (isTeaserWindow) {
            // Morning Teaser (10:00 AM - 1:59 PM WAT)
            const teaserKey = `townhall_teaser_${todayGathering.id}_${todayStr}`;
            const teaserText = getTownhallAlert({
              title: todayGathering.title,
              meetUrl: todayGathering.meetUrl,
              isFinalCall: false
            });

            if (!isDryRun) {
              await sendHeraldGroupBroadcast({
                text: teaserText,
                idempotencyKey: teaserKey,
                ritualType: 'townhall_teaser'
              });
            }
            dispatchesExecuted.push({ ritual: 'townhall_teaser', gatheringId: todayGathering.id, teaserKey });
          }

          if (isFinalCallWindow) {
            // Final Call (7:00 PM - 8:59 PM WAT)
            const finalKey = `townhall_final_call_${todayGathering.id}_${todayStr}`;
            const finalText = getTownhallAlert({
              title: todayGathering.title,
              meetUrl: todayGathering.meetUrl,
              isFinalCall: true
            });

            if (!isDryRun) {
              await sendHeraldGroupBroadcast({
                text: finalText,
                idempotencyKey: finalKey,
                ritualType: 'townhall_final_call'
              });
            }
            dispatchesExecuted.push({ ritual: 'townhall_final_call', gatheringId: todayGathering.id, finalKey });
          }
        } else if (isTeaserWindow) {
          // General Thursday Townhall + Chapter Culture Reminder when no specific gathering row is published
          const generalKey = `townhall_general_teaser_${todayStr}`;
          const generalText = getThursdayGeneralTownhallReminder();

          if (!isDryRun) {
            await sendHeraldGroupBroadcast({
              text: generalText,
              idempotencyKey: generalKey,
              ritualType: 'townhall_general_teaser'
            });
          }
          dispatchesExecuted.push({ ritual: 'townhall_general_teaser', generalKey });
        }
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 6. Friday Critique Countdown (WAT 14:00 - 18:00)
    // ──────────────────────────────────────────────────────────────────────────
    if (currentDay === 5 && watHour >= 14 && watHour < 18) {
      const unreviewedWorks = await Database.query(`
        SELECT s.id, s.title, s.genre, COUNT(pr.id) as review_count
        FROM submissions s
        LEFT JOIN peer_reviews pr ON pr.submission_id = s.id
        WHERE s.batch_status = 'active_batch'
        GROUP BY s.id, s.title, s.genre
        HAVING COUNT(pr.id) < 3
        ORDER BY review_count ASC, s.id ASC
        LIMIT 5
      `);

      const critiqueKey = `friday_critique_countdown_${todayStr}`;
      const critiqueText = getFridayCritiqueAlert({ unreviewedManuscripts: unreviewedWorks });

      if (!isDryRun) {
        await sendHeraldGroupBroadcast({
          text: critiqueText,
          idempotencyKey: critiqueKey,
          ritualType: 'critique_countdown'
        });
      }
      dispatchesExecuted.push({ ritual: 'critique_countdown', count: unreviewedWorks.length, critiqueKey });

      // Encourage moderators in PT: Community Management to rally peers to review unreviewed works
      if (unreviewedWorks.length > 0) {
        const modCritiqueKey = `mod_critique_gap_${todayStr}`;
        const gapList = unreviewedWorks.map((m, idx) => `${idx + 1}. *"${m.title}"* (${m.review_count}/3 critiques)`).join('\n');
        const modCritiqueText = `📝 *Critique Gap Alert — Let's Rally Our Readers!*\n\n` +
          `Before tonight's cycle wraps up, these manuscripts still need a few more kind eyes (< 3 reviews):\n\n` +
          `${gapList}\n\n` +
          `Hey team — when you pop into Town Hall today, please warmly encourage members to read and review their peers' works so every writer feels heard! 🕯️📖`;

        if (!isDryRun) {
          await sendVoxModGroupAlert({
            text: modCritiqueText,
            idempotencyKey: modCritiqueKey,
            ritualType: 'mod_critique_gap',
            mentionsEveryOne: true
          });
        }
        dispatchesExecuted.push({ ritual: 'mod_critique_gap', count: unreviewedWorks.length, modCritiqueKey });
      }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 7. Pilgrim Welfare Pulse -> PT: Community Management (28th, WAT 12:00 - 16:00)
    // ──────────────────────────────────────────────────────────────────────────
    const currentMonthDay = watDate.getUTCDate();
    if (currentMonthDay === 28 && watHour >= 12 && watHour < 16) {
      const silentMembers = await Database.query(`
        SELECT u.id, u.full_name as "fullName", u.whatsapp
        FROM users u
        WHERE u.membership_status = 'active'
          AND u.whatsapp IS NOT NULL
          AND (u.sabbatical_until IS NULL OR u.sabbatical_until < NOW())
          AND (u.last_submission_date IS NULL OR u.last_submission_date < CURRENT_DATE - INTERVAL '30 days')
          AND NOT EXISTS (
            SELECT 1 FROM peer_reviews pr 
            WHERE pr.reviewer_id = u.id AND pr.created_at >= CURRENT_DATE - INTERVAL '30 days'
          )
        LIMIT 10
      `);

      if (silentMembers.length > 0) {
        const welfareKey = `mod_welfare_pulse_${yearMonthStr}`;
        const listLines = silentMembers.map((m, idx) => {
          const clean = formatNigerianPhone(m.whatsapp);
          const link = clean ? `https://wa.me/${clean}` : 'No phone';
          return `${idx + 1}. *${m.fullName}*: ${link}`;
        }).join('\n');

        const alertText = `🌿 *Monthly Pilgrim Welfare Check-In (${yearMonthStr})*\n\n` +
          `Hey team — these fellow members haven't dropped a submission or review on Paper Thoughts in the past 30 days. ` +
          `Life gets heavy sometimes, so let's warmly reach out to one or two of them *from Paper Thoughts* just to check on how they're doing and let them know we miss them:\n\n` +
          `${listLines}`;

        if (!isDryRun) {
          await sendVoxModGroupAlert({
            text: alertText,
            idempotencyKey: welfareKey,
            ritualType: 'mod_welfare_pulse',
            mentionsEveryOne: true
          });
        }
        dispatchesExecuted.push({ ritual: 'mod_welfare_pulse', count: silentMembers.length, welfareKey });
      }
    }

    return NextResponse.json({
      success: true,
      dryRun: isDryRun,
      timestamp: now.toISOString(),
      dispatches: dispatchesExecuted
    });
  } catch (err) {
    console.error('[Herald Cron] Execution failure:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

