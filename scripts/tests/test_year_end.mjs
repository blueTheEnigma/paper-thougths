import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { canAccessAdminCapability } from '../../src/lib/auth/rbac.js';
import { csvEscape } from '../../src/lib/yearEnd/csv.js';
import {
  parsePositiveInt,
  resolveSurveyIdentity,
  validateYearEndSurveySubmission,
} from '../../src/lib/yearEnd/validation.js';
import { getYearEndGeneralEmail } from '../../src/lib/emailTemplates.js';

const ROOT = process.cwd();
let passed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.stack || err.message}`);
    process.exitCode = 1;
  }
}

function walkFiles(dir, exts = ['.js', '.jsx', '.mjs', '.ts', '.tsx']) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function makeValidSurveyAnswers(overrides = {}) {
  return {
    respondent_label: '',
    location: 'Zaria',
    activity_level: 'Active most months',
    botm_blockers: ['I kept up with most of them'],
    writing_blockers: ['Nothing, I submitted comfortably'],
    review_blockers: ['Nothing, I reviewed comfortably'],
    townhall_take: ['I enjoy them and join when I can'],
    reminders_helpfulness: 'Very helpful, they actually get me moving',
    community_vibe: 'Warm and easy to jump into',
    physical_meetups: 'Yes, I would love to attend',
    formats_2027: [
      'Dual BOTM tracks (choosing between 1 Fiction or 1 Non-Fiction pick each month)',
      'Paper buddies, a Paper Thoughts reading pair system',
    ],
    keep_doing: 'Keep the cozy Townhall banter!',
    fix_for_2027: 'More physical hangouts in Abuja and Zaria.',
    ...overrides,
  };
}

console.log('Running Year-End Celebration & 2027 Reset Unit & Security Tests...');

// ============================================================================
// 1. RBAC & Admin Route Guards
// ============================================================================
await test('1. RBAC: yearend capability matrix & admin route guards', () => {
  // Allowed contexts
  assert.equal(canAccessAdminCapability('yearend', { isSuperadmin: true }), true);
  assert.equal(
    canAccessAdminCapability('yearend', { permissions: ['community_manager'] }),
    true
  );
  assert.equal(canAccessAdminCapability('yearend', { isCommunityManager: true }), true);

  // Denied contexts (zero privilege leakage)
  assert.equal(canAccessAdminCapability('yearend', null), false);
  assert.equal(canAccessAdminCapability('yearend', {}), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: [] }), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: ['manage_crucible'] }), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: ['moderate_submissions'] }), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: ['manage_chapter_events'] }), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: ['manage_treasury'] }), false);
  assert.equal(canAccessAdminCapability('yearend', { permissions: ['view_sales_logs'] }), false);
  assert.equal(
    canAccessAdminCapability('yearend', {
      isEventsCurator: true,
      isTreasurer: true,
      isCrucibleManager: true,
    }),
    false
  );

  // Every /api/admin/year-end/**/route.js must enforce requireAdminCapability('yearend') and force-dynamic
  const adminYearendDir = path.join(ROOT, 'src/app/api/admin/year-end');
  const routeFiles = walkFiles(adminYearendDir, ['.js']).filter((f) => f.endsWith('route.js'));
  assert.ok(routeFiles.length >= 3, 'Expected at least 3 admin year-end API routes');

  for (const file of routeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.match(
      src,
      /requireAdminCapability\(\s*['"]yearend['"]\s*\)/,
      `${rel} must enforce requireAdminCapability('yearend')`
    );
    assert.match(
      src,
      /export\s+const\s+dynamic\s*=\s*['"]force-dynamic['"]/,
      `${rel} must export dynamic = 'force-dynamic'`
    );
  }

  // loadAdminDashboard keeps needsMembers in sync with yearend capability
  const loaderSrc = fs.readFileSync(
    path.join(ROOT, 'src/lib/admin/loadAdminDashboard.js'),
    'utf8'
  );
  assert.match(
    loaderSrc,
    /canAccessAdminCapability\(\s*['"]yearend['"]\s*,\s*accessContext\s*\)/,
    'loadAdminDashboard.js must include yearend in needsMembers'
  );
});

// ============================================================================
// 2. Survey Validation, "Other" Edge Cases & Anonymity Resolution
// ============================================================================
await test('2. Survey validation: required Q2-Q10, Other empty/stale text, Q11 max-3 & anonymity', () => {
  // Valid submission passes
  const validRes = validateYearEndSurveySubmission({
    body: { isAnonymous: false, answers: makeValidSurveyAnswers() },
    dbUser: { id: 42 },
  });
  assert.equal(validRes.ok, true);
  assert.equal(validRes.location, 'Zaria');
  assert.equal(validRes.activityLevel, 'Active most months');

  // Required Q2-Q10 rejections
  assert.equal(
    validateYearEndSurveySubmission({
      body: { answers: makeValidSurveyAnswers({ location: 'Mars' }) },
    }).ok,
    false
  );
  assert.equal(
    validateYearEndSurveySubmission({
      body: { answers: makeValidSurveyAnswers({ activity_level: '' }) },
    }).ok,
    false
  );
  for (const multiQ of ['botm_blockers', 'writing_blockers', 'review_blockers', 'townhall_take']) {
    // Empty selection fails
    assert.equal(
      validateYearEndSurveySubmission({
        body: { answers: makeValidSurveyAnswers({ [multiQ]: [] }) },
      }).ok,
      false,
      `${multiQ} must reject empty array`
    );
    // Sole 'Other' with blank _other fails
    assert.equal(
      validateYearEndSurveySubmission({
        body: { answers: makeValidSurveyAnswers({ [multiQ]: ['Other'], [`${multiQ}_other`]: '   ' }) },
      }).ok,
      false,
      `${multiQ} must reject sole Other with empty text`
    );
    // 'Other' alongside valid option with blank _other fails
    const baseVal = makeValidSurveyAnswers()[multiQ][0];
    assert.equal(
      validateYearEndSurveySubmission({
        body: { answers: makeValidSurveyAnswers({ [multiQ]: [baseVal, 'Other'], [`${multiQ}_other`]: '' }) },
      }).ok,
      false,
      `${multiQ} must reject Other with empty text`
    );
    // Stale _other text when 'Other' is NOT checked must NOT auto-push 'Other' and must be stripped
    const staleRes = validateYearEndSurveySubmission({
      body: {
        answers: makeValidSurveyAnswers({
          [multiQ]: [baseVal],
          [`${multiQ}_other`]: 'leftover draft text',
        }),
      },
    });
    assert.equal(staleRes.ok, true, `${multiQ} should allow valid picks with stale _other ignored`);
    assert.deepEqual(staleRes.sanitized[multiQ], [baseVal]);
    assert.equal(staleRes.sanitized[`${multiQ}_other`], undefined);
  }

  // Q8 & Q10 required single checks
  assert.equal(
    validateYearEndSurveySubmission({
      body: { answers: makeValidSurveyAnswers({ reminders_helpfulness: 'Invalid' }) },
    }).ok,
    false
  );
  assert.equal(
    validateYearEndSurveySubmission({
      body: { answers: makeValidSurveyAnswers({ physical_meetups: '' }) },
    }).ok,
    false
  );

  // Q9 'Other' validation & stale text stripping
  assert.equal(
    validateYearEndSurveySubmission({
      body: {
        answers: makeValidSurveyAnswers({
          community_vibe: 'Other',
          community_vibe_other: '   ',
        }),
      },
    }).ok,
    false,
    'Q9 must reject Other with empty text'
  );
  const q9ValidOther = validateYearEndSurveySubmission({
    body: {
      answers: makeValidSurveyAnswers({
        community_vibe: 'Other',
        community_vibe_other: 'Cozy but quiet mid-week',
      }),
    },
  });
  assert.equal(q9ValidOther.ok, true);
  assert.equal(q9ValidOther.sanitized.community_vibe_other, 'Cozy but quiet mid-week');

  const q9Stale = validateYearEndSurveySubmission({
    body: {
      answers: makeValidSurveyAnswers({
        community_vibe: 'Warm and easy to jump into',
        community_vibe_other: 'stale text',
      }),
    },
  });
  assert.equal(q9Stale.ok, true);
  assert.equal(q9Stale.sanitized.community_vibe_other, undefined);

  // Q11 max-3 cap & stale _other must NOT cause spurious 400 when 3 valid picks are chosen
  const q11Options = [
    'Online Open Mics during Townhalls (sharing poetry, essays, or short stories live)',
    'Storytelling & 5-minute mini-presentations (building public speaking skills)',
    'Dual BOTM tracks (choosing between 1 Fiction or 1 Non-Fiction pick each month)',
    'Paper buddies, a Paper Thoughts reading pair system',
  ];
  assert.equal(
    validateYearEndSurveySubmission({
      body: { answers: makeValidSurveyAnswers({ formats_2027: q11Options }) },
    }).ok,
    false,
    'Q11 must reject > 3 selections'
  );
  const q11ThreePlusStale = validateYearEndSurveySubmission({
    body: {
      answers: makeValidSurveyAnswers({
        formats_2027: q11Options.slice(0, 3),
        formats_2027_other: 'stale text after unchecking Other',
      }),
    },
  });
  assert.equal(q11ThreePlusStale.ok, true, 'Q11 must not auto-push Other on stale text');
  assert.equal(q11ThreePlusStale.sanitized.formats_2027.length, 3);
  assert.equal(q11ThreePlusStale.sanitized.formats_2027.includes('Other'), false);
  assert.equal(q11ThreePlusStale.sanitized.formats_2027_other, undefined);

  // Anonymity & identity resolution
  const memberAnon = resolveSurveyIdentity({
    body: { isAnonymous: true, answers: { respondent_label: 'Amina @amina' } },
    dbUser: { id: 77 },
  });
  assert.deepEqual(memberAnon, {
    isAnonymous: true,
    storedUserId: null,
    respondentLabel: null,
  });

  const memberIdentified = resolveSurveyIdentity({
    body: { isAnonymous: false, answers: { respondent_label: '  Amina  ' } },
    dbUser: { id: 77 },
  });
  assert.deepEqual(memberIdentified, {
    isAnonymous: false,
    storedUserId: 77,
    respondentLabel: 'Amina',
  });

  const guestWithLabel = resolveSurveyIdentity({
    body: { isAnonymous: true, answers: { respondent_label: '  Zainab (@zreads)  ' } },
    dbUser: null,
  });
  assert.deepEqual(guestWithLabel, {
    isAnonymous: false,
    storedUserId: null,
    respondentLabel: 'Zainab (@zreads)',
  });

  const guestBlank = resolveSurveyIdentity({
    body: { isAnonymous: false, answers: { respondent_label: '   ' } },
    dbUser: null,
  });
  assert.deepEqual(guestBlank, {
    isAnonymous: true,
    storedUserId: null,
    respondentLabel: null,
  });

  // Strict positive int helper
  assert.equal(parsePositiveInt('42'), 42);
  assert.equal(parsePositiveInt(7), 7);
  assert.equal(parsePositiveInt('12abc'), null);
  assert.equal(parsePositiveInt('-1'), null);
  assert.equal(parsePositiveInt('0'), null);
  assert.equal(parsePositiveInt(''), null);
});

// ============================================================================
// 3. Atomicity, Rate Limiting, IDOR, Caching & Batch Hardening (Static)
// ============================================================================
await test('3. Static security invariants: atomicity, FOR UPDATE, rate limit, IDOR & batch email', () => {
  const surveyRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/survey/year-end/route.js'),
    'utf8'
  );
  const compIdx = surveyRoute.indexOf('INSERT INTO year_end_survey_completions');
  const respIdx = surveyRoute.indexOf('INSERT INTO year_end_survey_responses');
  assert.ok(compIdx > -1 && respIdx > -1, 'Both survey inserts must exist');
  assert.ok(
    compIdx < respIdx,
    'year_end_survey_completions must be claimed BEFORE inserting year_end_survey_responses'
  );
  assert.match(surveyRoute, /ON CONFLICT\s*\(\s*survey_slug\s*,\s*user_id\s*\)\s*DO NOTHING/i);
  assert.match(surveyRoute, /RETURNING\s+id/i);
  assert.match(surveyRoute, /FOR UPDATE/i);
  assert.match(surveyRoute, /Database\.transaction/);
  assert.match(surveyRoute, /checkRateLimit/);
  assert.match(surveyRoute, /getClientIp/);
  assert.match(surveyRoute, /Retry-After/);

  const openRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/dashboard/founder-letters/[id]/open/route.js'),
    'utf8'
  );
  assert.match(openRoute, /await\s+params/);
  assert.match(openRoute, /\/\^\\d\+\$\//);
  assert.match(openRoute, /recipient_user_id\s*=\s*\$2\s+AND\s+is_published\s*=\s*TRUE/i);

  const statusRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/seasonal/status/route.js'),
    'utf8'
  );
  assert.match(statusRoute, /Cache-Control['"]\s*:\s*['"]no-store,\s*private['"]/);

  const lettersRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/admin/year-end/letters/route.js'),
    'utf8'
  );
  assert.match(lettersRoute, /\/\^\\d\+\$\//);
  assert.match(lettersRoute, /DELETE\s+FROM\s+founder_letters\s+WHERE\s+id\s*=\s*\$1\s+RETURNING\s+id/i);
  assert.match(lettersRoute, /status:\s*404/);

  const overviewRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/admin/year-end/overview/route.js'),
    'utf8'
  );
  assert.match(overviewRoute, /NOT EXISTS/);
  assert.match(overviewRoute, /remaining_count/);
  assert.match(overviewRoute, /\/\^\\d\+\$\//);

  const emailRoute = fs.readFileSync(
    path.join(ROOT, 'src/app/api/admin/year-end/email/route.js'),
    'utf8'
  );
  assert.match(emailRoute, /export\s+const\s+maxDuration\s*=\s*60/);
  assert.match(emailRoute, /getUsers2026StatsBatch/);
  assert.match(emailRoute, /'sending'/);
  assert.match(emailRoute, /2024[\s\S]*2035/);

  const emailLib = fs.readFileSync(path.join(ROOT, 'src/lib/email.js'), 'utf8');
  assert.match(emailLib, /AbortSignal\.timeout\(10000\)/);
  assert.match(emailLib, /res\.json\(\)\.catch\(\(\)\s*=>\s*\(\{\}\)\)/);

  const dbLib = fs.readFileSync(path.join(ROOT, 'src/lib/yearEnd/yearEndDb.js'), 'utf8');
  assert.match(dbLib, /export\s+async\s+function\s+getUsers2026StatsBatch/);
  assert.match(dbLib, /mae\.created_at\s*>=\s*\$1\s+AND\s+mae\.created_at\s*<\s*\$2/);
  assert.match(dbLib, /!r\.userId\s*&&\s*!r\.respondentLabel/);
});

// ============================================================================
// 4. Email Template (getYearEndGeneralEmail)
// ============================================================================
await test('4. Email template: XSS escaping, newline <br/>, stats fallback, P.S. toggle & CR/LF subject', () => {
  // XSS + CR/LF subject + newline preservation + P.S. note enabled
  const xssMail = getYearEndGeneralEmail({
    userName: '<script>alert(1)</script> Amina',
    stats: {
      chapter: 'Zaria <b>"Elite"</b>',
      leavesEarnedYear: 120,
      botmReviewsYear: 4,
      submissionsYear: 2,
    },
    customCopy: {
      subject: 'Happy 2026!\r\nBcc: attacker@evil.com\nX-Injected: true',
      greetingLead: 'Hello <img src=x onerror=alert(1)>',
      bodyParagraphs: ['Line one\nLine two with <b>bold</b>'],
      signOff: 'Warmth & <script>x</script>',
      signature: 'PT "Founders"',
    },
    surveyUrl: 'https://www.paperthoughts.org/survey?ref=" onclick="alert(1)',
    hasFounderNote: true,
    year: 2026,
  });

  assert.equal(/[\r\n]/.test(xssMail.subject), false, 'Subject must strip CR/LF');
  assert.ok(!xssMail.html.includes('<script>'), 'Raw <script> tag must be escaped');
  assert.ok(!xssMail.html.includes('<img src=x'), 'Raw <img> tag must be escaped');
  assert.ok(!xssMail.html.includes('" onclick="alert(1)'), 'ctaUrl must be HTML-escaped');
  assert.ok(xssMail.html.includes('Line one<br/>Line two'), 'Single newline should render as <br/>');
  assert.ok(xssMail.html.includes('Your 2026 Snapshot'), 'Non-zero stats should render snapshot card');
  assert.ok(xssMail.html.includes('wax-sealed note waiting for you'), 'P.S. should appear when hasFounderNote=true');

  // Zero-stat fallback & P.S. hidden when hasFounderNote=false
  const zeroMail = getYearEndGeneralEmail({
    userName: 'Tunde',
    stats: {
      leavesEarnedYear: 0,
      lifetimeLeaves: 0,
      botmReviewsYear: 0,
      submissionsYear: 0,
      peerReviewsYear: 0,
      gatheringsYear: 0,
      pitchesYear: 0,
    },
    hasFounderNote: false,
    year: 2026,
  });
  assert.ok(zeroMail.html.includes('A Fresh Page for 2027'), 'Zero stats must show fallback card');
  assert.ok(!zeroMail.html.includes('Your 2026 Snapshot'), 'Zero stats must hide snapshot card');
  assert.ok(!zeroMail.html.includes('wax-sealed note waiting for you'), 'P.S. must hide when hasFounderNote=false');

  // Lifetime leaves fallback when leavesEarnedYear is 0
  const lifetimeMail = getYearEndGeneralEmail({
    userName: 'Kemi',
    stats: { leavesEarnedYear: 0, lifetimeLeaves: 55 },
    hasFounderNote: false,
    year: 2026,
  });
  assert.ok(lifetimeMail.html.includes('Lifetime Leaves'));
  assert.ok(lifetimeMail.html.includes('55'));
});

// ============================================================================
// 5. CSV Formula Injection & RFC 4180 Escaping
// ============================================================================
await test('5. CSV escaping neutralizes formula triggers & applies RFC 4180 quoting', () => {
  assert.equal(csvEscape('=HYPERLINK("http://evil.com","Click")'), `"'=HYPERLINK(""http://evil.com"",""Click"")"`);
  assert.equal(csvEscape('  =SUM(A1:A10)'), `'  =SUM(A1:A10)`);
  assert.equal(csvEscape('+2348012345678'), `'+2348012345678`);
  assert.equal(csvEscape('-1+1'), `'-1+1`);
  assert.equal(csvEscape('@SUM(1,2)'), `"'@SUM(1,2)"`);
  assert.equal(csvEscape('\t=1+1'), `'\t=1+1`);
  assert.equal(csvEscape('\r=1+1'), `"'\r=1+1"`);
  assert.equal(csvEscape('  +cmd'), `'  +cmd`);

  // Standard RFC 4180 cases
  assert.equal(csvEscape('Plain text'), 'Plain text');
  assert.equal(csvEscape('Hello, world'), '"Hello, world"');
  assert.equal(csvEscape('He said "hi"'), '"He said ""hi"""');
  assert.equal(csvEscape('Line 1\nLine 2'), '"Line 1\nLine 2"');
  assert.equal(csvEscape(null), '');
  assert.equal(csvEscape(undefined), '');
  assert.equal(csvEscape(42), '42');
});

// ============================================================================
// 6. Schema Parity & Zero Runtime DDL in src/
// ============================================================================
await test('6. Schema parity across schema.sql & migrate_year_end.js + zero runtime DDL in src/', () => {
  const schemaSql = fs.readFileSync(path.join(ROOT, 'schema.sql'), 'utf8');
  const migrateJs = fs.readFileSync(path.join(ROOT, 'scripts/migrate_year_end.js'), 'utf8');

  const requiredTables = [
    'seasonal_event_settings',
    'year_end_survey_responses',
    'year_end_survey_completions',
    'founder_letters',
    'year_end_email_dispatches',
  ];

  for (const table of requiredTables) {
    const pattern = new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+${table}\\b`, 'i');
    assert.match(schemaSql, pattern, `schema.sql missing table ${table}`);
    assert.match(migrateJs, pattern, `scripts/migrate_year_end.js missing table ${table}`);
  }

  // Zero CREATE TABLE / ALTER TABLE / CREATE INDEX anywhere in src/
  const srcFiles = walkFiles(path.join(ROOT, 'src'));
  const ddlRegex = /\b(CREATE\s+TABLE|ALTER\s+TABLE|CREATE\s+(UNIQUE\s+)?INDEX)\b/i;
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      ddlRegex.test(content),
      false,
      `Forbidden runtime DDL found in ${path.relative(ROOT, file)}`
    );
  }
});

if (!process.exitCode) {
  console.log(`Year-End Suite passed: ${passed}/${passed} tests.`);
}
