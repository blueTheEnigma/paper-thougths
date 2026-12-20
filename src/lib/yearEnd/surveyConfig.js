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
  subject: 'Pull up a chair — 2026 is almost done 🎄',
  greetingLead:
    'December air is here. The year is packing its bags, and our little bookshop is stringing up its warm lights.\n\nMaybe you tore through a Book of the Month in two nights. Maybe you read three pages on your phone before sleep won. Maybe you typed a poem with shaking fingers and hit submit. Or maybe you carried a book in your bag all week while school, work, or NYSC got loud — and just laughed from the back row of the chat.\n\nWhatever your year looked like, you kept the lights on in this room.',
  bodyParagraphs: [
    'Now we want to set the table for 2027 — and we do not want to guess what you want.',
    'Give us 2 honest minutes. Tell us what made you smile, what felt clunky, and what would actually make you pull up a chair next year. You can stay completely anonymous if you want to be extra blunt — we can take it.',
    'Logged-in members also pick up +20 Leaves the second they hit send. The form closes December 27 so we can sit down and build 2027 around your real answers.',
  ],
  signOff: 'Thank you for staying in the room with us. Here is to louder laughs, better books, and braver pages next year.',
  signature: 'Morgan & Paper Thoughts',
};

export const DEFAULT_WHATSAPP_TOAST = `🎄 *Knock knock, Paper Thoughts — the year is almost out the door!*

Before 2026 turns off the lights, we hung up fairy lights on the site, dropped a tiny holiday note in your inbox, and set out a fresh blank page for *2027*. ✨

Whether you tore through every book this year, wrote at 2 a.m., or quietly laughed from the back row while life got loud — *thank you for keeping this room warm.* 🤎📚

Now pull up a chair for *2 minutes* and tell us the honest truth: what worked, what flopped, and what you actually want next year.

🕶️ Stay anonymous if you want to be blunt
🌿 Logged-in members get *+20 Leaves* automatically
⏳ Closes *December 27* so we can plan 2027 around your answers

👉 *Jump in here:* https://www.paperthoughts.org/survey

_(Psst — go peek at paperthoughts.org too, we dressed it up for Christmas 👀✨)_`;
