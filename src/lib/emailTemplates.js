// HTML Email Templates for Paper Thoughts Automated Weekly Reminder Sequence
import { signUnsubscribeToken, escapeHtml } from './auth/unsubscribeToken.js';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.paperthoughts.org';

function getFirstName(userName) {
  if (!userName || typeof userName !== 'string') return 'Dear Writer';
  const trimmed = userName.trim();
  if (!trimmed || trimmed.toLowerCase() === 'anonymous' || trimmed.toLowerCase() === 'user') return 'Dear Writer';
  const firstWord = trimmed.split(' ')[0];
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
}

function renderBaseLayout({ title, subtitle, contentHtml, ctaText, ctaUrl }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5EFE0; font-family: 'Georgia', 'Times New Roman', serif; color: #2C1A0E; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F5EFE0; padding: 30px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #20070E; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 35px rgba(0,0,0,0.2); border: 1px solid rgba(242, 169, 138, 0.25);">
          
          <!-- Brand Header -->
          <tr>
            <td style="padding: 35px 30px 25px 30px; text-align: center; background: linear-gradient(180deg, #330A17 0%, #20070E 100%);">
              <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 12px;">
                    <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M25 45C25 41 29 38 34 38C39 38 43 41 43 45V90H25V45Z" fill="#FAF7F2" />
                      <circle cx="34" cy="24" r="6" fill="#FAF7F2" />
                      <path d="M44 35C44 30 49 26 56 26C63 26 68 30 68 35V90H44V35Z" fill="#FAF7F2" />
                      <circle cx="56" cy="14" r="7" fill="#FAF7F2" />
                      <path d="M69 45C69 41 73 38 78 38C83 38 87 41 87 45V90H69V45Z" fill="#FAF7F2" />
                      <circle cx="78" cy="24" r="6" fill="#FAF7F2" />
                      <path d="M53 90V96L56 94L59 96V90H53Z" fill="#C96A42" />
                    </svg>
                  </td>
                  <td style="vertical-align: middle; text-align: left;">
                    <div style="font-size: 19px; font-weight: bold; letter-spacing: 2px; color: #FAF7F2; text-transform: uppercase;">PAPER THOUGHTS</div>
                    <div style="font-size: 10px; font-weight: bold; letter-spacing: 2.5px; color: #F2A98A; text-transform: uppercase;">WE LIVE IN THE LINES</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Banner Title -->
          <tr>
            <td style="padding: 0 30px 20px 30px; text-align: center;">
              <h1 style="margin: 0 0 8px 0; font-size: 25px; font-weight: bold; color: #FAF7F2; font-family: 'Georgia', serif;">${title}</h1>
              ${subtitle ? `<p style="margin: 0; font-size: 14px; font-style: italic; color: #F2A98A;">${subtitle}</p>` : ''}
            </td>
          </tr>

          <!-- Body Card (Parchment Texture Look) -->
          <tr>
            <td style="padding: 0 25px 25px 25px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FFF5EC; border-radius: 16px; padding: 28px 25px; border: 1px solid rgba(44, 26, 14, 0.15);">
                <tr>
                  <td style="font-size: 15px; color: #2C1A0E; font-family: 'Georgia', serif; line-height: 1.7;">
                    ${contentHtml}
                    
                    ${ctaText && ctaUrl ? `
                      <div style="margin-top: 30px; text-align: center;">
                        <a href="${escapeHtml(ctaUrl)}" target="_blank" style="display: inline-block; padding: 15px 32px; background: linear-gradient(135deg, #5C1A2E 0%, #C96A42 100%); color: #FAF7F2; text-decoration: none; font-size: 13px; font-weight: bold; border-radius: 12px; letter-spacing: 1.5px; text-transform: uppercase; box-shadow: 0 4px 14px rgba(92, 26, 46, 0.35);">
                          ${ctaText} →
                        </a>
                      </div>
                    ` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 30px 30px 30px; text-align: center; border-top: 1px solid rgba(255,255,255,0.08);">
              <p style="margin: 0 0 10px 0; font-size: 12px; color: rgba(250, 247, 242, 0.65);">
                Paper Thoughts Reading Community • Zaria | Kaduna | Abuja
              </p>
              <p style="margin: 0; font-size: 11px; color: rgba(250, 247, 242, 0.4);">
                You are receiving this automated call as a crosser of Paper Thoughts.<br/>
                <a href="${BASE_URL}/dashboard" style="color: #F2A98A; text-decoration: underline;">Manage your preferences</a> in your dashboard.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

// 1. Monday 08:00 AM: New Prompt Release Call
export function getMondayPromptReleaseEmail({ userName, weeklyPrompt, storyPrompt, poemPrompt }) {
  const firstName = getFirstName(userName);
  const prompt = weeklyPrompt || storyPrompt || poemPrompt || 'Write about an unexpected meeting. Two strangers cross paths and something changes.';
  const content = `
    <p style="margin-top: 0;">Good morning, <strong>${firstName}</strong>,</p>
    <p>A new week opens across Zaria, Kaduna, and Abuja, and the gates of <strong>The Writers' Village</strong> are officially thrown wide for a new literary quest.</p>
    <p>Every great story begins with an unexpected knock at the door or a sudden scent in the air. Here is your active writing prompt for this week’s expedition:</p>
    
    <div style="background-color: #FAF7F2; border-left: 4px solid #C96A42; padding: 18px; border-radius: 8px; margin: 20px 0; border-top: 1px solid rgba(44, 26, 14, 0.08); border-right: 1px solid rgba(44, 26, 14, 0.08); border-bottom: 1px solid rgba(44, 26, 14, 0.08);">
      <div style="font-size: 11px; font-weight: bold; color: #5C1A2E; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">📜 Weekly Writing Prompt · Stories &amp; Poetry</div>
      <div style="font-size: 16px; font-style: italic; color: #2C1A0E; line-height: 1.5;">"${prompt}"</div>
      <div style="font-size: 12px; color: #C96A42; margin-top: 8px; font-weight: 500;">Let how the prompt makes you feel guide your pen — submit as short fiction, prose, or a poem.</div>
    </div>

    <p>Step into the Village early. Draft your lines, launch your island into The Page Pirate, and claim your milestone tokens for the weekly ledger!</p>
  `;

  return {
    subject: `✨ Step Into the Village: New Weekly Prompt Unlocked! | Paper Thoughts`,
    html: renderBaseLayout({
      title: `The Monday Call to Write`,
      subtitle: `The Writers' Village is open for the new weekly drop`,
      contentHtml: content,
      ctaText: `Step Into The Village`,
      ctaUrl: `${BASE_URL}/village`
    })
  };
}

// 2. Wednesday 08:00 AM: Mid-Week Writing Draft Nudge
export function getWednesdayDraftNudgeEmail({ userName, weeklyPrompt, storyPrompt, poemPrompt }) {
  const firstName = getFirstName(userName);
  const prompt = weeklyPrompt || storyPrompt || poemPrompt;
  const content = `
    <p style="margin-top: 0;">Hello <strong>${firstName}</strong>,</p>
    <p>We are officially at the mid-week mark. The ink is drying on desk pages across the chapter towns, and the Writers' Village is alive with early drafts.</p>
    
    <div style="background-color: #FAF7F2; border: 1px dashed rgba(92, 26, 46, 0.3); padding: 18px; border-radius: 12px; margin: 20px 0; text-align: center;">
      <div style="font-size: 11px; font-weight: bold; color: #C96A42; text-transform: uppercase; letter-spacing: 1px;">Mid-Week Truth</div>
      <div style="font-size: 15px; font-weight: bold; color: #5C1A2E; margin-top: 5px; font-style: italic;">"Drafting is simply you telling yourself the story for the first time."</div>
    </div>

    ${prompt ? `
      <p style="font-size: 13px; color: #2C1A0E; margin-bottom: 4px;"><strong>Active Writing Prompt (Stories &amp; Poetry):</strong></p>
      <p style="font-size: 13px; font-style: italic; color: #5C1A2E; margin-top: 0; padding-left: 10px; border-left: 2px solid #C96A42;">"${prompt}"</p>
    ` : ''}

    <p>Don't wait for Friday night pressure. Pop open your draft editor in the Village today and bring your thoughts into the light!</p>
  `;

  return {
    subject: `✍️ Mid-Week in the Village: How's Your Draft Coming Along?`,
    html: renderBaseLayout({
      title: `Mid-Week Writing Nudge`,
      subtitle: `Your manuscript is waiting in the Village`,
      contentHtml: content,
      ctaText: `Open Your Village Draft`,
      ctaUrl: `${BASE_URL}/village`
    })
  };
}

// 3. Friday 08:00 AM: Final Submission Deadline Reminder
export function getFridayDeadlineReminderEmail({ userName }) {
  const firstName = getFirstName(userName);
  const content = `
    <p style="margin-top: 0;">Happy Friday, <strong>${firstName}</strong>!</p>
    <p>The sun is rising on the final day of this week's drop. Tonight at **11:59 PM**, the submission portal in the Writers' Village locks for the weekly cycle.</p>
    
    <div style="background-color: #330A17; color: #FAF7F2; padding: 18px; border-radius: 14px; margin: 20px 0; text-align: center; border: 1px solid rgba(242, 169, 138, 0.3);">
      <div style="font-size: 11px; font-weight: bold; color: #F2A98A; text-transform: uppercase; letter-spacing: 1.5px;">⏰ Cutoff Warning</div>
      <div style="font-size: 18px; font-weight: bold; margin-top: 4px; color: #FAF7F2;">Friday Midnight Cutoff</div>
      <div style="font-size: 12px; color: rgba(250, 247, 242, 0.7); margin-top: 2px;">Submit before 11:59 PM to enter the active review cycle</div>
    </div>

    <p><strong>Why submit your work today?</strong></p>
    <ul style="padding-left: 20px; margin: 10px 0; font-size: 14px;">
      <li style="margin-bottom: 6px;">Earn your weekly <strong>Milestone Tokens</strong> and keep your streak intact.</li>
      <li style="margin-bottom: 6px;">Sail into The Page Pirate reading quest with writers across Zaria, Kaduna, &amp; Abuja.</li>
      <li style="margin-bottom: 6px;">Receive your custom <strong>AI Editorial Synthesis Report</strong>.</li>
    </ul>

    <p>Polishing your draft takes only 10 minutes. Step up to the Village desk before midnight!</p>
  `;

  return {
    subject: `⏰ Final Hours in the Village: Submit Before Midnight Cutoff!`,
    html: renderBaseLayout({
      title: `Final Submission Deadline Call`,
      subtitle: `Weekly cycle closes tonight at 11:59 PM`,
      contentHtml: content,
      ctaText: `Submit To The Village`,
      ctaUrl: `${BASE_URL}/village`
    })
  };
}

// 4. Saturday 10:00 AM: Weekend BOTM Reading & Review Check-In
export function getSaturdayBotmEmail({ userName, botmTitle, botmAuthor, botmTeaser }) {
  const firstName = getFirstName(userName);
  const content = `
    <p style="margin-top: 0;">Happy weekend, <strong>${firstName}</strong>!</p>
    <p>The week’s writing drops are resting, and the weekend reading lounge is officially open across all chapter towns.</p>
    <p>Grab a warm cup of coffee or tea, sink into a quiet corner, and explore what our community is reading right now:</p>
    
    ${botmTitle ? `
      <div style="background-color: #FAF7F2; border: 1px solid rgba(92, 26, 46, 0.2); padding: 18px; border-radius: 14px; margin: 20px 0;">
        <div style="font-size: 10px; font-weight: bold; color: #C96A42; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">📖 Featured Book of the Month</div>
        <div style="font-size: 18px; font-weight: bold; color: #5C1A2E;">${botmTitle}</div>
        <div style="font-size: 13px; font-weight: bold; color: #8D5B4C; margin-bottom: 10px;">by ${botmAuthor || 'Community Pick'}</div>
        ${botmTeaser ? `<div style="font-size: 13px; font-style: italic; color: #2C1A0E; line-height: 1.5;">"${botmTeaser}"</div>` : ''}
      </div>
    ` : ''}

    <p>Join the collective discussions: post your reviews, join chapter buddy reads, or pick up physical hardcopies from the Bookstore!</p>
  `;

  return {
    subject: `📚 Weekend in the Homeland: Book of the Month & Reading Lounge`,
    html: renderBaseLayout({
      title: `The Weekend Reading Lounge`,
      subtitle: `Grab a cup, open a book, and join the conversation`,
      contentHtml: content,
      ctaText: `Enter Reading Lounge`,
      ctaUrl: `${BASE_URL}/discussion`
    })
  };
}

// 5. Monthly Embers Re-engagement Call (for Evicted Members)
export function getEvictedMonthlyEmbersEmail({ userName, email }) {
  const firstName = getFirstName(userName);
  const cleanEmail = (email || '').trim().toLowerCase();
  const unsubToken = signUnsubscribeToken(cleanEmail);
  const unsubUrl = `${BASE_URL}/api/unsubscribe?email=${encodeURIComponent(cleanEmail)}&token=${encodeURIComponent(unsubToken)}`;
  const content = `
    <p style="margin-top: 0;">Dear <strong>${firstName}</strong>,</p>
    <p>A quiet evening settles over the Sanctuary. Though your desk in the Writers’ Village has rested for some time, your legacy in Paper Thoughts remains unbroken.</p>
    
    <div style="background-color: #FAF7F2; border: 1px solid rgba(201, 106, 66, 0.3); padding: 18px; border-radius: 14px; margin: 20px 0; text-align: center;">
      <div style="font-size: 11px; font-weight: bold; color: #C96A42; text-transform: uppercase; letter-spacing: 1.5px;">The Sanctuary Oath</div>
      <div style="font-size: 16px; font-weight: bold; color: #20070E; margin-top: 4px;">Your Leaves & Milestones Are Preserved</div>
      <div style="font-size: 12px; color: #5C1A2E; margin-top: 4px;">Nothing has been wiped. Your wallet and ink are waiting intact.</div>
    </div>

    <p>When you are ready to return to our shared fires, <strong>The Returner’s Crossing</strong> is open. It takes only a short reflection and a fresh reading critique to renew your active key.</p>
    <p style="font-size: 11px; color: #8D5B4C; margin-top: 25px;">
      If you no longer wish to receive these monthly embers notices, you may 
      <a href="${unsubUrl}" style="color: #C96A42; text-decoration: underline;">unsubscribe with 1-click here</a>.
    </p>
  `;

  return {
    subject: `🕯️ The Embers Still Glow: The Returner’s Crossing is Open | Paper Thoughts`,
    html: renderBaseLayout({
      title: `The Embers Still Glow`,
      subtitle: `Your place at the table is waiting whenever you are ready`,
      contentHtml: content,
      ctaText: `Visit The Returner’s Crossing`,
      ctaUrl: `${BASE_URL}/returners-crossing`
    })
  };
}

// 6. Sanctuary Standing Notice: Probation Strike Warning
export function getMonthlyAuditStrikeEmail({ userName, strikes = 1, botmMisses = 0 }) {
  const firstName = getFirstName(userName);
  const content = `
    <p style="margin-top: 0;">Greetings <strong>${firstName}</strong>,</p>
    <p>Following our monthly community audit, we noticed that you missed participating in last month's writing drops or Page Pirate reading quests.</p>
    
    <div style="background-color: #330A17; color: #FAF7F2; padding: 18px; border-radius: 14px; margin: 20px 0; border: 1px solid rgba(242, 169, 138, 0.3);">
      <div style="font-size: 11px; font-weight: bold; color: #F2A98A; text-transform: uppercase; letter-spacing: 1.5px;">Current Standing</div>
      <div style="font-size: 20px; font-weight: bold; margin-top: 4px; color: #FAF7F2;">
        Probation Strike ${strikes} of 3
      </div>
      <div style="font-size: 12px; color: rgba(250, 247, 242, 0.7); margin-top: 2px;">
        ${botmMisses > 0 ? `${botmMisses} consecutive Book of the Month review(s) missed • ` : ''}3 strikes trigger eviction lockout
      </div>
    </div>

    <p><strong>How to clear or protect your standing?</strong></p>
    <ul style="padding-left: 20px; margin: 10px 0; font-size: 14px;">
      <li style="margin-bottom: 6px;"><strong>Explore 1 Story Island:</strong> Visit The Page Pirate and leave one genuine treasure note to secure active standing this month.</li>
      <li style="margin-bottom: 6px;"><strong>Request Sabbatical Grace:</strong> Experiencing exams, illness, or intense workload? Turn on your Sabbatical Shield in your settings to pause all strike obligations.</li>
    </ul>

    <p>We believe in your voice and want you with us. See you in the lines!</p>
  `;

  return {
    subject: `⚠️ Paper Thoughts Sanctuary Notice: Probation Strike Recorded (${strikes}/3)`,
    html: renderBaseLayout({
      title: `Sanctuary Standing Notice`,
      subtitle: `Your monthly participation status and grace options`,
      contentHtml: content,
      ctaText: `Sail to The Page Pirate`,
      ctaUrl: `${BASE_URL}/dashboard/review`
    })
  };
}

// 7. Author Helpful Critique Confirmation Alert
export function getHelpfulCritiqueEarnedEmail({ reviewerName, manuscriptTitle, leavesAwarded = 10 }) {
  const firstName = getFirstName(reviewerName);
  const content = `
    <p style="margin-top: 0;">Wonderful news, <strong>${firstName}</strong>!</p>
    <p>An author has read your review on <em>"${manuscriptTitle || 'their manuscript'}"</em> and officially confirmed it as <strong>Genuinely Helpful</strong>!</p>
    
    <div style="background-color: #FAF7F2; border-left: 4px solid #C96A42; padding: 18px; border-radius: 10px; margin: 20px 0; text-align: center;">
      <div style="font-size: 11px; font-weight: bold; color: #C96A42; text-transform: uppercase; letter-spacing: 1px;">Craft Honor</div>
      <div style="font-size: 24px; font-weight: bold; color: #20070E; margin-top: 4px;">+${leavesAwarded} Spendable Leaves 🍃</div>
      <div style="font-size: 12px; color: #5C1A2E; margin-top: 4px;">Transferred directly from the Community Treasury to your balance</div>
    </div>

    <p>Great feedback sharpens both the explorer and the writer. Thank you for bringing treasure to the craft.</p>
  `;

  return {
    subject: `🏴‍☠️ Your Treasure Note Struck True: +${leavesAwarded} Leaves Awarded! | Paper Thoughts`,
    html: renderBaseLayout({
      title: `Treasure Note Confirmed Helpful!`,
      subtitle: `The author found deep value in your words`,
      contentHtml: content,
      ctaText: `View Updated Leaves Balance`,
      ctaUrl: `${BASE_URL}/dashboard`
    })
  };
}

// 8. Automated Silver Bullet Shield Notice
export function getSilverBulletShieldEmail({ userName, remainingBullets = 0 }) {
  const firstName = getFirstName(userName);
  const content = `
    <p style="margin-top: 0;">Greetings <strong>${firstName}</strong>,</p>
    <p>Following our monthly community audit, we noticed that you missed participating in last month's writing drops or Page Pirate reading quests.</p>
    
    <div style="background-color: #120308; color: #FAF7F2; padding: 18px; border-radius: 14px; margin: 20px 0; border: 1px solid rgba(242, 169, 138, 0.4); text-align: center;">
      <div style="font-size: 11px; font-weight: bold; color: #F2A98A; text-transform: uppercase; letter-spacing: 1.5px;">Honor Shield Activated</div>
      <div style="font-size: 20px; font-weight: bold; margin-top: 4px; color: #FAF7F2;">
        🛡️ Silver Bullet Consumed
      </div>
      <div style="font-size: 12px; color: #F2A98A; margin-top: 4px;">
        0 Strikes Added • ${remainingBullets} Silver Bullet(s) Remaining
      </div>
    </div>

    <p>Because you earned a <strong>Silver Bullet</strong> through your dedication on the Annual Crucible, the Sanctuary has automatically shielded your standing. You received zero strikes this cycle.</p>
    <p>Step back into the lines whenever you are ready. See you in the Village!</p>
  `;

  return {
    subject: `🛡️ Silver Bullet Shield Activated: Inactivity Strike Absorbed | Paper Thoughts`,
    html: renderBaseLayout({
      title: `Silver Bullet Shield Activated`,
      subtitle: `Your annual honor has protected your standing`,
      contentHtml: content,
      ctaText: `Step Into The Village`,
      ctaUrl: `${BASE_URL}/village`
    })
  };
}

// 9. The Sanctuary Codex: Full Rules & Economy Guide
export function getSanctuaryCodexAnnouncementEmail({ userName }) {
  const firstName = getFirstName(userName);
  const content = `
    <p style="margin-top: 0;">Warm greetings, <strong>${firstName}</strong>,</p>
    <p>Over the past weeks, the foundations of <strong>Paper Thoughts</strong> have been reforged into an immersive literary guild. Whether you are a founding scribe or freshly stepping across the threshold, our sanctuary is designed to honor your reading, sharpen your craft, and reward your dedication.</p>
    
    <div style="background-color: #330A17; color: #FAF7F2; padding: 20px; border-radius: 14px; margin: 24px 0; border: 1px solid rgba(242, 169, 138, 0.35); text-align: center;">
      <div style="font-size: 11px; font-weight: bold; color: #F2A98A; text-transform: uppercase; letter-spacing: 2px;">THE SANCTUARY CODEX</div>
      <div style="font-size: 21px; font-weight: bold; margin-top: 4px; color: #FAF7F2; font-family: 'Georgia', serif;">
        The Six Sacred Pillars of Our Fellowship
      </div>
      <div style="font-size: 12px; color: rgba(250, 247, 242, 0.7); margin-top: 4px;">
        Everything you need to know about our economy, standings, and rewards
      </div>
    </div>

    <!-- Pillar 1 -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🍃 1. The Treasure Chest &amp; Leaves Economy (Read, Explore &amp; Buy Books)
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        Every Paper Leaf has real tangible value: <strong>1 Leaf = ₦10 at checkout</strong> to purchase physical hardcopies in our Bookstore. You earn <strong>+5 Leaves</strong> instantly on every genuine peer review, and an additional <strong>+10 Leaves</strong> funded from the Community Treasury whenever the author confirms your critique as helpful (or automatically after 8 days).
      </p>
    </div>

    <!-- Pillar 2 -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🏆 2. The Monthly Council of Ten & Living Anthology Honors
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        Every month, Paper Thoughts celebrates the <strong>Monthly Council of Ten</strong>—honoring our 3 Captains of the Paper Ship (The Page Pirate), 6 Anthology Inductees (Top 3 Fiction & Top 3 Poetry), and our Sanctuary Bookie with substantial <strong>Treasure Chest Leaves, Milestone Tokens, and Lore Badges</strong>:
      </p>
      <ul style="font-size: 13px; color: #2C1A0E; margin: 8px 0 0 18px; padding: 0; line-height: 1.6;">
        <li><strong>The Page Pirate (Captains of the Paper Ship):</strong> 👑 1st: +150 Leaves • +2.0 Tokens | 🥈 2nd: +100 Leaves • +1.2 Tokens | 🥉 3rd: +50 Leaves • +0.8 Tokens.</li>
        <li><strong>The Living Anthology:</strong> On the final Thursday of every cycle, the editorial board inducts the month’s finest short stories and poems into the permanent Anthology with up to +100 Leaves, +1.5 Tokens, and official social media laureate cards.</li>
        <li><strong>Sanctuary Bookie:</strong> Crowned discussion leader for the Book of the Month receives +50 Leaves & +1.0 Token.</li>
      </ul>
    </div>

    <!-- Pillar 3: Event Attendance -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🏛️ 3. Event Attendance & The Keeper Tier Journey
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        Showing up for community gatherings now directly powers your literary rank. Every verified check-in to a physical or virtual Salon meeting awards <strong>+0.5 Milestone Tokens</strong> toward the coveted <strong>Keeper Tier</strong> (10.0 tokens), alongside punctuality Leaves (up to +25 Leaves for the first arrival).
      </p>
    </div>

    <!-- Pillar 4 -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        ⚖️ 4. Sanctuary Standing & Inactivity Strikes
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        To ensure our community remains vibrant, members are asked to participate in at least one writing drop or Page Pirate quest every 30 days. Missing a month records a probation strike. If a member accumulates 3 strikes without grace, their seat is locked to preserve guild standards.
      </p>
    </div>

    <!-- Pillar 5 -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🎓 5. Academic & Exam Sabbatical Shield
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        We know life and university exams demand focus. Any student or member undergoing exams, thesis defenses, or demanding transitions can activate a <strong>30-Day or 60-Day Sabbatical Shield</strong> directly in their dashboard settings once per calendar year. While active, all review quotas and strikes are paused.
      </p>
    </div>

    <!-- Pillar 6 -->
    <div style="margin-bottom: 22px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🕯️ 6. The Returner’s Crossing (Preserved Wallets)
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        If you are ever locked out due to inactivity, <strong>your leaves and milestone tokens are NEVER erased</strong>. They remain safely frozen in the sanctuary vault. When you are ready to rekindle your seat, simply walk <em>The Returner’s Crossing</em> to restore your active key.
      </p>
    </div>

    <!-- Pillar 7 -->
    <div style="margin-bottom: 20px;">
      <div style="font-size: 14px; font-weight: bold; color: #5C1A2E;">
        🔔 7. Native PWA Lock-Screen Notifications
      </div>
      <p style="font-size: 13.5px; color: #2C1A0E; margin: 6px 0 0 0; line-height: 1.6;">
        No app store download is required. Simply visit your dashboard on mobile or desktop and tap the <strong>Bell Icon</strong> beside your profile to enable real-time lock-screen alerts for critique feedback, prompt drops, and book arrivals.
      </p>
    </div>

    <p style="margin-top: 25px; border-top: 1px solid rgba(44, 26, 14, 0.1); padding-top: 15px;">
      We live in the lines. May your pen stay sharp, your eyes stay curious, and your seat at the hearth stay warm!
    </p>
  `;

  return {
    subject: `📜 The Sanctuary Codex: New Community Rituals, Economy & Protections | Paper Thoughts`,
    html: renderBaseLayout({
      title: `The Sanctuary Codex`,
      subtitle: `The newly reforged rules, economy, and protections of Paper Thoughts`,
      contentHtml: content,
      ctaText: `Explore Your Dashboard`,
      ctaUrl: `${BASE_URL}/dashboard`
    })
  };
}

export function getAnthologyLaureateAnnouncementEmail({
  recipientName,
  honors = [] // array of { title, category, rank, citation, prizeAmount }
}) {
  const firstName = getFirstName(recipientName);

  const honorsHtml = honors.map(h => {
    const ordinal = h.rank === 1 ? '1st Place' : h.rank === 2 ? '2nd Place' : '3rd Place';
    const categoryLabel = h.category === 'poem' ? 'Poetry' : 'Fiction & Prose';
    return `
      <div style="margin-bottom: 24px; padding: 18px 20px; background-color: #FAF7F2; border-radius: 12px; border-left: 4px solid #C96A42;">
        <div style="font-size: 11px; font-family: monospace; letter-spacing: 1.5px; text-transform: uppercase; color: #C96A42; font-weight: bold;">
          🌿 ${ordinal.toUpperCase()} · ${categoryLabel.toUpperCase()}
        </div>
        <div style="font-size: 18px; font-weight: bold; color: #20070E; margin: 4px 0 8px 0; font-family: 'Georgia', serif;">
          "${h.title}"
        </div>
        <div style="font-size: 13.5px; font-style: italic; color: #5C1A2E; margin-bottom: 10px; line-height: 1.6;">
          "${h.citation}"
        </div>
        <div style="font-size: 11px; color: #6B5E4F; font-family: monospace;">
          — Ufuoma Morgan, Chief Creative Director
        </div>
      </div>
    `;
  }).join('');

  const contentHtml = `
    <p>Dear ${firstName},</p>
    <p>
      It is with boundless excitement and literary pride that we write to inform you that your work has been selected as an official <strong>October Laureate</strong> in the Paper Thoughts Living Anthology!
    </p>

    <div style="margin: 25px 0;">
      ${honorsHtml}
    </div>

    <p style="margin-top: 15px;">
      <strong>What this means for you:</strong>
    </p>
    <ul style="padding-left: 20px; margin: 10px 0;">
      <li style="margin-bottom: 8px;">
        <strong>Eternal Induction:</strong> Your manuscript is permanently published on the Living Anthology, accessible to readers and critics worldwide without a login gate.
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Bi-Token Economy Rewards:</strong> 100 Spendable Leaves & 100 Lifetime Leaves have been credited to your Sanctuary account.
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Council of Ten Honors:</strong> You are officially crowned on the Clubhouse Honors and your winning manuscript is consecrated in the Paper Thoughts Living Anthology!
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Annual Anthology Inclusion:</strong> Your winning piece has been automatically shortlisted for the inaugural <em>Paper Thoughts Anthology: Volume 1 (2026)</em> collector's edition print and e-book!
      </li>
    </ul>

    <p style="margin-top: 25px; border-top: 1px solid rgba(44, 26, 14, 0.1); padding-top: 15px;">
      Congratulations on writing words that refused to stay quiet. We live in the lines!
    </p>
    <p style="margin: 5px 0 0 0; font-style: italic; color: #5C1A2E;">
      — Ufuoma Morgan &amp; The Paper Thoughts Editorial Board
    </p>
  `;

  return {
    subject: `🌿 Congratulations! You've been crowned an October Laureate in the Living Anthology | Paper Thoughts`,
    html: renderBaseLayout({
      title: `You Are An October Laureate`,
      subtitle: `Honoring the finest manuscripts of the Paper Thoughts Sanctuary`,
      contentHtml,
      ctaText: `View Your Laureate Card on the Anthology`,
      ctaUrl: `${BASE_URL}/anthology`
    })
  };
}

/**
 * Cozy "Christmas Eve Bookshop" festive layout dedicated to the annual Year-End email.
 * Pure table-based inline HTML/CSS so fairy lights & bookmark framing render cleanly across
 * Gmail mobile, Apple Mail, and Outlook without blocked external images.
 */
function renderFestiveYearEndLayout({ title, subtitle, contentHtml, ctaText, ctaUrl, year }) {
  const safeCtaUrl = ctaUrl ? escapeHtml(ctaUrl) : '';
  const bulbColors = ['#FFE299', '#F5B596', '#D44262', '#FFF3CF', '#7BB686', '#FFE299', '#F5B596', '#D44262', '#FFE299'];
  const bulbsHtml = bulbColors
    .map(
      (hex, idx) => `
        <td align="center" style="padding: 0 6px; vertical-align: top;">
          <div style="width: 3px; height: ${idx % 2 === 0 ? 6 : 11}px; background-color: rgba(255,226,153,0.35); margin: 0 auto;"></div>
          <div style="width: 9px; height: 12px; border-radius: 50%; background-color: ${hex}; box-shadow: 0 0 10px ${hex}; margin: 0 auto;"></div>
        </td>
      `
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EFE6D5; font-family: 'Georgia', 'Times New Roman', serif; color: #2C1A0E; line-height: 1.75;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #EFE6D5; padding: 24px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #20070E; border-radius: 24px; overflow: hidden; box-shadow: 0 16px 42px rgba(32,7,14,0.28); border: 1px solid rgba(255, 215, 130, 0.35);">

          <!-- Top Pine-Gold-Copper Holiday Ribbon -->
          <tr>
            <td style="height: 5px; background: linear-gradient(90deg, #5E946C 0%, #FFD782 50%, #C96A42 100%); font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- Glowing Fairy-Light Garland Row -->
          <tr>
            <td align="center" style="padding: 0 18px 8px 18px; background-color: #2B0813;">
              <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  ${bulbsHtml}
                </tr>
              </table>
            </td>
          </tr>

          <!-- Brand Masthead + Cozy Title -->
          <tr>
            <td style="padding: 18px 28px 24px 28px; text-align: center; background: linear-gradient(180deg, #2B0813 0%, #20070E 100%);">
              <div style="font-size: 11px; font-weight: bold; letter-spacing: 3px; color: #FFD782; text-transform: uppercase; font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin-bottom: 10px;">
                🎄 PAPER THOUGHTS · ${year}
              </div>
              <h1 style="margin: 0 0 8px 0; font-size: 27px; font-weight: bold; color: #FAF7F2; font-family: 'Georgia', serif; line-height: 1.25;">
                ${title}
              </h1>
              ${subtitle ? `<p style="margin: 0; font-size: 14px; font-style: italic; color: #F2A98A;">${subtitle}</p>` : ''}
            </td>
          </tr>

          <!-- Warm Archival Letter Card -->
          <tr>
            <td style="padding: 0 18px 24px 18px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FBF7EE; border-radius: 18px; border: 1px solid rgba(201, 106, 66, 0.28);">
                <tr>
                  <td style="padding: 28px 24px; font-size: 15.5px; color: #2C1A0E; font-family: 'Georgia', serif; line-height: 1.78;">
                    ${contentHtml}

                    ${ctaText && safeCtaUrl ? `
                      <div style="margin: 28px 0 8px 0; text-align: center;">
                        <a href="${safeCtaUrl}" target="_blank" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #5C1A2E 0%, #C96A42 100%); color: #FAF7F2; text-decoration: none; font-size: 14px; font-weight: bold; border-radius: 14px; letter-spacing: 0.6px; font-family: -apple-system, BlinkMacSystemFont, sans-serif; box-shadow: 0 6px 18px rgba(92, 26, 46, 0.35); border: 1px solid rgba(255, 215, 130, 0.45);">
                          ${ctaText} →
                        </a>
                      </div>
                    ` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Warm Holiday Footer -->
          <tr>
            <td style="padding: 16px 26px 28px 26px; text-align: center; border-top: 1px solid rgba(255,255,255,0.08);">
              <p style="margin: 0 0 8px 0; font-size: 12px; color: rgba(250, 247, 242, 0.72); font-family: -apple-system, BlinkMacSystemFont, sans-serif;">
                Paper Thoughts • Zaria · Kaduna · Abuja · Everywhere You Read
              </p>
              <p style="margin: 0; font-size: 11px; color: rgba(250, 247, 242, 0.45); font-family: -apple-system, BlinkMacSystemFont, sans-serif;">
                We live in the lines. <a href="${BASE_URL}/dashboard" style="color: #F2A98A; text-decoration: underline;">Visit your dashboard</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * General End-of-Year Founder's Email with quiet personalized 2026 PT stats + Survey CTA.
 * Gracefully hides zeroed stats so quieter members feel warmly welcomed too.
 */
export function getYearEndGeneralEmail({
  userName,
  stats = {},
  customCopy = {},
  surveyUrl = `${BASE_URL}/survey`,
  hasFounderNote = false,
  year = 2026,
}) {
  const firstName = getFirstName(userName);
  const rawSubject =
    (customCopy.subject && customCopy.subject.trim()) ||
    `Pull up a chair — ${year} is almost done 🎄`;
  const subject = rawSubject.replace(/[\r\n]+/g, ' ').trim().slice(0, 200);

  const greetingLead =
    (customCopy.greetingLead && customCopy.greetingLead.trim()) ||
    `December air is here. The year is packing its bags, and our little bookshop is stringing up its warm lights.\n\nMaybe you tore through a Book of the Month in two nights. Maybe you read three pages on your phone before sleep won. Maybe you typed a poem with shaking fingers and hit submit. Or maybe you carried a book in your bag all week while school, work, or NYSC got loud — and just laughed from the back row of the chat.\n\nWhatever your year looked like, you kept the lights on in this room.`;

  const bodyParagraphs = Array.isArray(customCopy.bodyParagraphs) && customCopy.bodyParagraphs.length > 0
    ? customCopy.bodyParagraphs.filter((p) => typeof p === 'string' && p.trim())
    : [
        `Now we want to set the table for ${year + 1} — and we do not want to guess what you want.`,
        `Give us 2 honest minutes. Tell us what made you smile, what felt clunky, and what would actually make you pull up a chair next year. You can stay completely anonymous if you want to be extra blunt — we can take it.`,
        `Logged-in members also pick up +20 Leaves the second they hit send. The form closes December 27 so we can sit down and build ${year + 1} around your real answers.`,
      ];

  const signOff =
    (customCopy.signOff && customCopy.signOff.trim()) ||
    `Thank you for staying in the room with us. Here is to louder laughs, better books, and braver pages next year.`;

  const signature =
    (customCopy.signature && customCopy.signature.trim()) ||
    `Morgan & Paper Thoughts`;

  // Collect only non-zero year highlights so nobody sees awkward rows of 0s
  const statItems = [];
  if (Number(stats.leavesEarnedYear || 0) > 0) {
    statItems.push({ label: `${year} Leaves Earned`, value: `${Number(stats.leavesEarnedYear).toLocaleString()} 🌿` });
  } else if (Number(stats.lifetimeLeaves || 0) > 0) {
    statItems.push({ label: 'Lifetime Leaves', value: `${Number(stats.lifetimeLeaves).toLocaleString()} 🌿` });
  }
  if (Number(stats.botmReviewsYear || 0) > 0) {
    statItems.push({ label: 'BOTM Reviews', value: `${stats.botmReviewsYear} 📖` });
  }
  if (Number(stats.submissionsYear || 0) > 0) {
    statItems.push({ label: 'Pieces Shared', value: `${stats.submissionsYear} ✍️` });
  }
  if (Number(stats.peerReviewsYear || 0) > 0) {
    statItems.push({ label: 'Peer Reviews Given', value: `${stats.peerReviewsYear} 💬` });
  }
  if (Number(stats.gatheringsYear || 0) > 0) {
    statItems.push({ label: 'Hangouts Attended', value: `${stats.gatheringsYear} 🏛️` });
  }
  if (Number(stats.pitchesYear || 0) > 0) {
    statItems.push({ label: 'Books Pitched', value: `${stats.pitchesYear} ✨` });
  }

  let statsBlockHtml = '';
  if (statItems.length > 0) {
    const cellsHtml = statItems
      .slice(0, 6)
      .map(
        (item) => `
          <td style="padding: 6px; width: 50%; vertical-align: top;">
            <div style="background-color: #FFFFFF; border: 1px solid rgba(92, 26, 46, 0.14); border-radius: 12px; padding: 12px 10px; text-align: center;">
              <div style="font-size: 20px; font-weight: bold; color: #5C1A2E; font-family: 'Georgia', serif;">${escapeHtml(item.value)}</div>
              <div style="font-size: 10.5px; color: #7a5c4d; text-transform: uppercase; letter-spacing: 0.9px; margin-top: 4px; font-family: -apple-system, BlinkMacSystemFont, sans-serif;">${escapeHtml(item.label)}</div>
            </div>
          </td>
        `
      );

    // Pair into 2-column rows for rock-solid mobile email client rendering
    const rowsHtml = [];
    for (let i = 0; i < cellsHtml.length; i += 2) {
      rowsHtml.push(`<tr>${cellsHtml[i]}${cellsHtml[i + 1] || '<td style="padding:6px;width:50%;"></td>'}</tr>`);
    }

    statsBlockHtml = `
      <div style="margin: 24px 0; background-color: #FFF9F0; border: 1px dashed rgba(201, 106, 66, 0.45); border-radius: 16px; overflow: hidden;">
        <div style="height: 3px; background: linear-gradient(90deg, #5E946C 0%, #FFD782 50%, #C96A42 100%);"></div>
        <div style="padding: 16px 12px 14px 12px;">
          <div style="text-align: center; font-size: 11px; font-weight: bold; letter-spacing: 1.8px; text-transform: uppercase; color: #C96A42; margin-bottom: 10px; font-family: -apple-system, BlinkMacSystemFont, sans-serif;">
            🔖 Your ${year} Snapshot${stats.chapter ? ` · ${escapeHtml(stats.chapter)}` : ''}
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            ${rowsHtml.join('')}
          </table>
        </div>
      </div>
    `;
  } else {
    statsBlockHtml = `
      <div style="margin: 24px 0; background-color: #FFF9F0; border: 1px dashed rgba(201, 106, 66, 0.45); border-left: 4px solid #5E946C; border-radius: 14px; padding: 16px 18px;">
        <div style="font-size: 11px; font-weight: bold; letter-spacing: 1.4px; text-transform: uppercase; color: #5C1A2E; margin-bottom: 6px; font-family: -apple-system, BlinkMacSystemFont, sans-serif;">
          🔖 A Fresh Page for ${year + 1} ✨
        </div>
        <p style="margin: 0; font-size: 14px; color: #2C1A0E; font-style: italic; line-height: 1.65;">
          Even if ${year} got loud and kept you quiet on the site, your chair in this room is still saved — and we would love your honest take on how to make ${year + 1} easier to jump into.
        </p>
      </div>
    `;
  }

  const founderNotePsHtml = hasFounderNote
    ? `
      <div style="margin-top: 22px; padding: 15px 18px; background-color: #20070E; color: #FAF7F2; border-radius: 14px; text-align: center; font-size: 13.5px; border: 1px solid rgba(255, 215, 130, 0.35);">
        <strong style="color: #FFD782;">P.S.</strong> There is a personal wax-sealed note waiting for you on your <a href="${BASE_URL}/dashboard" style="color: #F2A98A; text-decoration: underline; font-weight: bold;">Paper Thoughts dashboard</a>. ✨
      </div>
    `
    : '';

  const leadParagraphsHtml = greetingLead
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin: 0 0 14px 0;">${escapeHtml(p).replace(/\r?\n/g, '<br/>')}</p>`)
    .join('');

  const paragraphsHtml = bodyParagraphs
    .map((p) => `<p style="margin: 0 0 14px 0;">${escapeHtml(p).replace(/\r?\n/g, '<br/>')}</p>`)
    .join('');

  const contentHtml = `
    <p style="margin: 0 0 14px 0; font-size: 16px;">Hey <strong style="color: #5C1A2E;">${escapeHtml(firstName)}</strong>,</p>
    ${leadParagraphsHtml}
    ${statsBlockHtml}
    ${paragraphsHtml}
    <p style="margin: 20px 0 6px 0; border-top: 1px solid rgba(92, 26, 46, 0.12); padding-top: 16px;">${escapeHtml(signOff)}</p>
    <p style="margin: 0; font-style: italic; font-weight: bold; color: #5C1A2E; font-size: 16px;">— ${escapeHtml(signature)}</p>
    ${founderNotePsHtml}
  `;

  return {
    subject,
    html: renderFestiveYearEndLayout({
      title: `Pull Up a Chair ✨`,
      subtitle: `One last page for ${year} — and a 2-minute check-in for ${year + 1}`,
      contentHtml,
      ctaText: `Help Us Set the ${year + 1} Table`,
      ctaUrl: surveyUrl,
      year,
    }),
  };
}
