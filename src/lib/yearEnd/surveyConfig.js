/**
 * Pure client-safe specification for "Paper Thoughts: 2026 Check-In & 2027 Reset".
 * Easy, warm, playful everyday words — zero stuffiness.
 */

export const SEASONAL_EVENT_KEY = 'year_end_2026';
export const SURVEY_SLUG = '2026-reset';
export const DEFAULT_SURVEY_REWARD_LEAVES = 20;

export const DEFAULT_SEASONAL_SETTINGS = {
  eventKey: SEASONAL_EVENT_KEY,
  snowEnabled: true,
  snowEndsAt: '2027-01-10T23:59:59+01:00',
  surveyEnabled: true,
  surveyEndsAt: '2026-12-27T23:59:59+01:00',
  surveyRewardLeaves: DEFAULT_SURVEY_REWARD_LEAVES,
};

export const SURVEY_META = {
  title: 'Paper Thoughts: 2026 Check-In & 2027 Reset',
  shortTitle: '2026 Check-In & 2027 Reset',
  subtitle:
    'Before we step into 2027, we want your honest take on what worked this year, what did not, and what you want to see next. Takes about 2 minutes. Names are optional, so feel free to be blunt.',
  estimatedTime: '2 mins',
};

export const SURVEY_SECTIONS = [
  {
    id: 'quick_context',
    stepNumber: 1,
    badge: 'Part 1 of 3',
    title: 'Quick Hello',
    blurb: 'Just a tiny bit of context before we dive in.',
    questions: [
      {
        id: 'respondent_label',
        number: 1,
        type: 'text',
        required: false,
        label: 'Name or WhatsApp handle (Optional)',
        helper: 'Leave blank to stay anonymous, or drop it if you are open to a quick follow-up.',
        placeholder: 'e.g. Amina or @amina_reads',
      },
      {
        id: 'location',
        number: 2,
        type: 'single',
        required: true,
        label: 'Where are you based right now?',
        options: [
          'Zaria',
          'Abuja',
          'Kaduna',
          'Elsewhere in Nigeria',
          'Outside Nigeria',
        ],
      },
      {
        id: 'activity_level',
        number: 3,
        type: 'single',
        required: true,
        label: 'How active were you on paperthoughts.org in 2026?',
        options: [
          'Active most months',
          'Used it a few times',
          'Registered, then drifted off',
          'Have not logged in yet',
        ],
      },
    ],
  },
  {
    id: 'core_activities',
    stepNumber: 2,
    badge: 'Part 2 of 3',
    title: 'The Real Talk',
    blurb: 'Be brutally honest — this is how we make 2027 way better for you.',
    questions: [
      {
        id: 'botm_blockers',
        number: 4,
        type: 'multi',
        required: true,
        hasOther: true,
        label: 'Book of the Month (BOTM): What got in the way of reading the BOTM this year?',
        helper: 'Pick all that apply.',
        options: [
          'Book picks did not catch my interest',
          'Hard to get the book (physical copy or e-book)',
          'School, work, or NYSC took over',
          'Lost momentum reading on my own',
          'I kept up with most of them',
        ],
      },
      {
        id: 'writing_blockers',
        number: 5,
        type: 'multi',
        required: true,
        hasOther: true,
        label: "Writing (Writer's Village): What kept you from submitting poems or stories on paperthoughts.org?",
        helper: 'Pick all that apply.',
        options: [
          'I am mostly here as a reader, not a writer',
          'Felt shy or nervous putting my drafts out there',
          'Prompts did not click with me, or deadlines came too fast',
          'Stepping outside WhatsApp felt unfamiliar / not sure how to submit',
          'No time (school, work, or NYSC)',
          'Nothing, I submitted comfortably',
        ],
      },
      {
        id: 'review_blockers',
        number: 6,
        type: 'multi',
        required: true,
        hasOther: true,
        label: "Reviewing (Review Page): What kept you from reviewing other members' pieces?",
        helper: 'Pick all that apply.',
        options: [
          'Felt unqualified to critique or was not sure what to say',
          'The review format felt confusing or took too long',
          'Stepping outside WhatsApp felt unfamiliar / forgot once I left chat',
          'Mobile speed or layout felt clunky',
          'No time (school, work, or NYSC)',
          'Nothing, I reviewed comfortably',
        ],
      },
      {
        id: 'townhall_take',
        number: 7,
        type: 'multi',
        required: true,
        hasOther: true,
        label: 'Townhall Calls: What is your honest take on our weekly Townhall meetings?',
        helper: 'Pick all that apply.',
        options: [
          'I enjoy them and join when I can',
          'The day or time does not work for me',
          'Weekly feels too frequent (bi-weekly or monthly would be better)',
          'Not always sure what the call is about, or sessions feel too long',
          'Network or data issues make live calls tough',
          'I rarely notice when they are happening',
        ],
      },
    ],
  },
  {
    id: 'vibe_and_2027',
    stepNumber: 3,
    badge: 'Part 3 of 3',
    title: 'Vibe Check & 2027 Wishlist',
    blurb: 'Last stretch! Tell us what you want more of next year.',
    questions: [
      {
        id: 'reminders_helpfulness',
        number: 8,
        type: 'single',
        required: true,
        label: 'How helpful are our automated WhatsApp and email reminders right now?',
        options: [
          'Very helpful, they actually get me moving',
          'Helpful, but I still forget once I leave WhatsApp',
          'Too frequent / I mostly skim past them',
          'I rarely notice them',
        ],
      },
      {
        id: 'community_vibe',
        number: 9,
        type: 'single',
        required: true,
        hasOther: true,
        label: 'How does the community vibe feel to you right now?',
        options: [
          'Warm and easy to jump into',
          'Friendly, though mostly the same few voices talk',
          'Hard to bond without more in-person hangouts',
          'Quiet or disconnected',
        ],
      },
      {
        id: 'physical_meetups',
        number: 10,
        type: 'single',
        required: true,
        label: 'Are you interested in book-centered physical meetups in your city in 2027?',
        options: [
          'Yes, I would love to attend',
          'Yes, and I am willing to help coordinate',
          'Online works better for me right now',
        ],
      },
      {
        id: 'formats_2027',
        number: 11,
        type: 'multi',
        required: false,
        maxSelections: 3,
        hasOther: true,
        label: 'Which of these new formats for 2027 would you actually participate in?',
        helper: 'Pick up to 3 you would genuinely show up for (optional).',
        options: [
          'Online Open Mics during Townhalls (sharing poetry, essays, or short stories live)',
          'Storytelling & 5-minute mini-presentations (building public speaking skills)',
          'Dual BOTM tracks (choosing between 1 Fiction or 1 Non-Fiction pick each month)',
          'Live writing sprints & peer review circles (boosting Writer\'s Village & review-page activity)',
          'Paper buddies, a Paper Thoughts reading pair system',
        ],
      },
      {
        id: 'keep_doing',
        number: 12,
        type: 'textarea',
        required: false,
        label: 'What worked well in 2026 that we should definitely keep doing? (Optional)',
        placeholder: 'A book, a hangout, a feature, a vibe — tell us what hit right...',
      },
      {
        id: 'fix_for_2027',
        number: 13,
        type: 'textarea',
        required: false,
        label: 'What did not work well in 2026, or what is one thing we must fix for 2027? (Optional)',
        placeholder: 'Be as blunt as you want — we are listening closely...',
      },
    ],
  },
];

export const ALL_SURVEY_QUESTIONS = SURVEY_SECTIONS.flatMap((s) => s.questions);

export const DEFAULT_EOY_EMAIL_COPY = {
  subject: 'Thank you for 2026 — and help us cook 2027 ✨',
  greetingLead:
    'We made it to the end of 2026 — and honestly, Paper Thoughts only feels like home because you showed up to be part of it.',
  bodyParagraphs: [
    'Whether you read every single Book of the Month, dropped a poem at midnight, cheered someone on in the group chat, or just quietly lurked and rooted for us from the corner — thank you. Building a real reading and writing home takes heart, and you brought yours.',
    'Before we flip the page to 2027, I want to hear the unfiltered truth from you: what hit, what flopped, and what would make you excited to show up next year. It takes about 2 minutes, you can stay anonymous if you want, and logged-in members automatically pick up +20 Leaves as a tiny thank-you.',
    'The form closes on December 27 so we can sit down and actually plan 2027 around your answers.',
  ],
  signOff: 'Here is to more books, louder laughs, and braver pages in 2027.',
  signature: 'With warmth, Paper Thoughts',
};

export const DEFAULT_WHATSAPP_TOAST = `✨ *Happy Almost-New-Year, Paper Thoughts!* ✨

Before 2026 wraps up, I just want to say a huge *thank you* to every single person in this room — the fast readers, the shy writers, the midnight reviewers, the Townhall regulars, and even the quiet lurkers holding down the back row. Paper Thoughts is what it is because of *you*. 🤎📚

Now we want to build *2027* with you, not just for you.

Please spare *2 minutes* for our quick Year-End Check-In (you can stay anonymous if you want to be extra blunt — we can take it 😄). Logged-in members also get *+20 Leaves* automatically when they submit!

👉 *Fill it right here:* https://www.paperthoughts.org/survey

⏳ *Closes December 27* so we can actually plan 2027 around your honest feedback.

Let's cook something special for next year. Happy holidays, everyone! ❄️✨`;
