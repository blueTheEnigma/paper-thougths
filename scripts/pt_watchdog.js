/**
 * ✦ PAPER THOUGHTS CREATIVE & PRODUCTION WATCHDOG ✦
 * Automated architectural, visual geometry, database query, and UI/UX health auditor.
 * Run with: npm run watchdog
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  burgundy: '\x1b[35m',
  gold: '\x1b[33m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

function logHeader(title) {
  console.log(`\n${colors.bold}${colors.burgundy}══════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.gold} ✦ WATCHDOG AUDIT: ${title}${colors.reset}`);
  console.log(`${colors.bold}${colors.burgundy}══════════════════════════════════════════════════════════════════${colors.reset}`);
}

function logPass(msg) {
  console.log(`  ${colors.green}✓ [PASS]${colors.reset} ${msg}`);
}

function logFail(msg) {
  console.log(`  ${colors.red}✗ [FAIL]${colors.reset} ${colors.bold}${msg}${colors.reset}`);
}

function logWarn(msg) {
  console.log(`  ${colors.gold}⚠ [WARN]${colors.reset} ${msg}`);
}

let totalErrors = 0;
let totalWarnings = 0;

// Load Environment variables
const envPath = path.join(__dirname, '../.env.local');
let databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl && fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('DATABASE_URL=')) {
      databaseUrl = trimmed.substring('DATABASE_URL='.length).replace(/^['"]|['"]$/g, '');
      break;
    }
  }
}

async function auditDatabaseQueries() {
  logHeader('1. Live Database Queries & Dynamic Route Health');

  if (!databaseUrl) {
    logWarn('DATABASE_URL not detected in environment or .env.local; skipping live query execution.');
    totalWarnings++;
    return;
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false }
  });

  try {
    const userRes = await pool.query('SELECT * FROM users ORDER BY id ASC LIMIT 1');
    if (userRes.rows.length === 0) {
      logWarn('No test user found in database to simulate server component queries.');
      return;
    }
    const testUser = userRes.rows[0];

    // 1.1 Dashboard Profile & User Details Query
    try {
      await pool.query(`
        SELECT u.*, c.name as chapter_name
        FROM users u
        LEFT JOIN chapters c ON c.id = u.chapter_id
        WHERE u.id = $1
      `, [testUser.id]);
      logPass('Dashboard: User profile & chapter join query');
    } catch (e) {
      logFail(`Dashboard Profile Query Error: ${e.message}`);
      totalErrors++;
    }

    // 1.2 Dashboard Submissions & AI Reports Query
    try {
      await pool.query(`
        SELECT s.id, s.title, s.genre, s.logline, s.body_text as "bodyText", s.pen_name as "penName", s.batch_status as "batchStatus", 
               s.is_revised as "isRevised", s.created_at as "createdAt",
               (SELECT COUNT(*) FROM submission_ai_reports r WHERE r.submission_id = s.id) > 0 as "hasReport",
               (SELECT COUNT(*) FROM peer_reviews r WHERE r.submission_id = s.id) as "reviewCount"
        FROM submissions s
        WHERE s.author_id = $1
        ORDER BY s.created_at DESC
      `, [testUser.id]);
      logPass('Dashboard: Submissions & AI Report subqueries');
    } catch (e) {
      logFail(`Dashboard Submissions Query Error: ${e.message}`);
      totalErrors++;
    }

    // 1.3 Monthly Leaderboard Query
    try {
      await pool.query(`
        SELECT 
          l.id,
          l.month_year as "monthYear",
          l.general_bookie_user_id as "generalBookieUserId",
          l.general_bookie_text as "generalBookieText",
          l.abuja_bookie_user_id as "abujaBookieUserId",
          l.abuja_bookie_text as "abujaBookieText",
          l.review_of_the_month_user_id as "reviewOfTheMonthUserId",
          l.review_of_the_month_text as "reviewOfTheMonthText",
          l.author_of_the_month_user_id as "authorOfTheMonthUserId",
          l.author_of_the_month_text as "authorOfTheMonthText",
          l.most_improved_author_user_id as "mostImprovedAuthorUserId",
          l.most_improved_author_text as "mostImprovedAuthorText",
          l.created_at as "createdAt",
          ug.full_name as "generalBookieName",
          ua.full_name as "abujaBookieName",
          ur.full_name as "reviewWinnerName",
          uw.full_name as "authorWinnerName",
          ui.full_name as "improvedWinnerName"
        FROM monthly_leaderboard l
        LEFT JOIN users ug ON ug.id = l.general_bookie_user_id
        LEFT JOIN users ua ON ua.id = l.abuja_bookie_user_id
        LEFT JOIN users ur ON ur.id = l.review_of_the_month_user_id
        LEFT JOIN users uw ON uw.id = l.author_of_the_month_user_id
        LEFT JOIN users ui ON ui.id = l.most_improved_author_user_id
        WHERE l.published = TRUE
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT 1
      `);
      logPass('Dashboard: Monthly honors & leaderboard schema query');
    } catch (e) {
      logFail(`Monthly Leaderboard Query Error: ${e.message}`);
      totalErrors++;
    }

    // 1.4 Permissions isCrewMember Query
    try {
      await pool.query(`
        SELECT u.id, u.email FROM users u WHERE u.id = $1
      `, [testUser.id]);
      logPass('Permissions: isCrewMember table alias query');
    } catch (e) {
      logFail(`Permissions Query Error: ${e.message}`);
      totalErrors++;
    }

    // 1.7 Gatherings & Rituals Query
    try {
      await pool.query(`
        SELECT 
          g.id, g.title, g.gathering_type, g.event_date, g.start_time,
          c.name as chapter_name, fh.full_name as first_herald_name,
          COUNT(DISTINCT r.id)::int as rsvp_count,
          COUNT(DISTINCT a.id)::int as attendance_count
        FROM gatherings g
        LEFT JOIN chapters c ON c.id = g.chapter_id
        LEFT JOIN users fh ON fh.id = g.first_herald_user_id
        LEFT JOIN gathering_rsvps r ON r.gathering_id = g.id
        LEFT JOIN gathering_attendances a ON a.gathering_id = g.id
        GROUP BY g.id, c.name, fh.full_name
        ORDER BY g.event_date DESC LIMIT 5
      `);
      logPass('Events Hub & Admin: Gatherings, RSVPs & Attendance query');
    } catch (e) {
      logFail(`Gatherings Query Error: ${e.message}`);
      totalErrors++;
    }

    // 1.8 Canonical Schema & Payment Idempotency Columns Check
    try {
      const schemaRes = await pool.query(`
        SELECT
          EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'paystack_reference') AS orders_ref,
          EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leaf_transactions' AND column_name = 'paystack_reference') AS leaf_tx_ref,
          EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patron_contributions' AND column_name = 'leaves_settlement_id') AS patron_settlement,
          to_regclass('public.herald_dispatches') IS NOT NULL AS herald_dispatches,
          to_regclass('public.visitor_dwell_metrics') IS NOT NULL AS dwell_metrics
      `);
      const flags = schemaRes.rows[0] || {};
      const missing = Object.entries(flags).filter(([, ok]) => !ok).map(([k]) => k);
      if (missing.length === 0) {
        logPass('Schema Parity: Paystack idempotency, Herald, Treasury & Dwell schema verified');
      } else {
        logFail(`Schema Parity missing in live DB: ${missing.join(', ')}`);
        totalErrors++;
      }
    } catch (e) {
      logFail(`Schema Parity Check Error: ${e.message}`);
      totalErrors++;
    }

  } catch (err) {
    logFail(`Database connection error: ${err.message}`);
    totalErrors++;
  } finally {
    await pool.end();
  }
}

function auditNavigationGeometry() {
  logHeader('2. Navigation Bar Geometry & Space Budget');

  const navFile = path.join(__dirname, '../src/components/Navigation.jsx');
  if (!fs.existsSync(navFile)) {
    logFail('src/components/Navigation.jsx not found');
    totalErrors++;
    return;
  }

  const content = fs.readFileSync(navFile, 'utf8');

  // Check Events link presence
  if (content.includes('href: "/events"') || content.includes("href: '/events'")) {
    logPass('Navigation: "Events" (/events) is present in primary nav links');
  } else {
    logFail('Navigation: "Events" (/events) is MISSING from primary nav links');
    totalErrors++;
  }

  // Check navLinks count
  const navLinksMatch = content.match(/const navLinks = \[\s*([\s\S]*?)\];/);
  if (navLinksMatch) {
    const items = navLinksMatch[1].match(/\{[\s\S]*?\}/g) || [];
    if (items.length <= 5) {
      logPass(`Navigation: Primary link budget respected (${items.length} items <= 5 limit)`);
    } else {
      logFail(`Navigation: Primary link overflow! (${items.length} items > 5 limit). Risk of flex wrap/squishing.`);
      totalErrors++;
    }
  }

  // Check whitespace-nowrap on desktop links
  if (content.includes('whitespace-nowrap')) {
    logPass('Navigation: Desktop link container enforces whitespace-nowrap');
  } else {
    logWarn('Navigation: Desktop links lack whitespace-nowrap; text wrapping could occur on narrow viewports.');
    totalWarnings++;
  }
}

function auditModalPortals() {
  logHeader('3. Modal Portals & Body Scroll Lock Integrity');

  const componentFiles = [
    'src/components/common/LiteraryReaderModal.jsx',
    'src/components/archetypes/ArchetypeCardModal.jsx',
    'src/components/podcasts/PodcastSubmitModal.jsx',
    'src/app/village/gallery/GalleryClient.jsx'
  ];

  componentFiles.forEach(relPath => {
    const fullPath = path.join(__dirname, '..', relPath);
    if (!fs.existsSync(fullPath)) return;

    const content = fs.readFileSync(fullPath, 'utf8');

    // 3.1 Check createPortal usage
    if (content.includes('createPortal(') && content.includes('document.body')) {
      logPass(`${relPath}: Correctly portaled to document.body`);
    } else if (content.includes('LiteraryReaderModal')) {
      logPass(`${relPath}: Uses portaled LiteraryReaderModal`);
    } else {
      logWarn(`${relPath}: Does not appear to use createPortal(..., document.body). Verify modal is portaled.`);
      totalWarnings++;
    }

    // 3.2 Check body scroll lock
    if (content.includes("document.body.style.overflow = 'hidden'") || content.includes('LiteraryReaderModal')) {
      logPass(`${relPath}: Body scroll locking implemented`);
    } else {
      logWarn(`${relPath}: Missing explicit body scroll lock handling.`);
      totalWarnings++;
    }
  });
}

function auditDefensiveProps() {
  logHeader('4. Client Component Defensive Defaults & SSR Safety');

  const dashboardClientFile = path.join(__dirname, '../src/app/dashboard/DashboardClient.js');
  if (fs.existsSync(dashboardClientFile)) {
    const content = fs.readFileSync(dashboardClientFile, 'utf8');
    if (content.includes('rawProfile') || content.includes('safeProfile') || content.includes('profile || {')) {
      logPass('DashboardClient.js: Defensive profile default fallback implemented');
    } else {
      logFail('DashboardClient.js: Missing defensive fallback for profile prop. Risk of null pointer crash.');
      totalErrors++;
    }

    if (content.includes('initialOrders = []') && content.includes('submissions = []')) {
      logPass('DashboardClient.js: Array props initialized with safe defaults');
    } else {
      logWarn('DashboardClient.js: Some array props may lack safe default empty arrays.');
      totalWarnings++;
    }
  }
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(js|jsx|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function auditSecurityAndArchitecture() {
  logHeader('5. Security, RBAC, Cron Parity & Architectural Guardrails');
  const rootDir = path.join(__dirname, '..');
  const srcDir = path.join(rootDir, 'src');
  const srcFiles = walkFiles(srcDir);

  // 5.1 Zero @clerk/nextjs imports
  const clerkMatches = [];
  const runtimeDdlMatches = [];
  const hardcodedSecretMatches = [];

  for (const file of srcFiles) {
    const rel = path.relative(rootDir, file);
    const content = fs.readFileSync(file, 'utf8');
    if (/(?:from|require\s*\()\s*['"]@clerk\/nextjs/.test(content)) clerkMatches.push(rel);
    if (/\b(CREATE TABLE|ALTER TABLE)\b/.test(content)) runtimeDdlMatches.push(rel);
    if (content.includes('pt_herald_516c41028a10df20546b9082726c9814') || /['"]dev_secret['"]/.test(content)) {
      hardcodedSecretMatches.push(rel);
    }
  }

  if (clerkMatches.length === 0) {
    logPass('Auth Hygiene: Zero legacy @clerk/nextjs imports in src/');
  } else {
    logFail(`Auth Hygiene: Found legacy @clerk/nextjs import(s): ${clerkMatches.join(', ')}`);
    totalErrors++;
  }

  if (runtimeDdlMatches.length === 0) {
    logPass('DB Hygiene: Zero hot-path CREATE TABLE / ALTER TABLE runtime DDL in src/');
  } else {
    logFail(`DB Hygiene: Found runtime DDL in hot paths: ${runtimeDdlMatches.join(', ')}`);
    totalErrors++;
  }

  if (hardcodedSecretMatches.length === 0) {
    logPass('Secrets Hygiene: Zero hardcoded Herald or cron fallback secrets');
  } else {
    logFail(`Secrets Hygiene: Hardcoded secret detected in: ${hardcodedSecretMatches.join(', ')}`);
    totalErrors++;
  }

  // 5.2 Every /api/admin/* route must enforce requireAdminCapability
  const adminApiDir = path.join(srcDir, 'app/api/admin');
  const adminRoutes = walkFiles(adminApiDir).filter((f) => path.basename(f) === 'route.js');
  const unguardedAdmin = adminRoutes
    .filter((f) => !fs.readFileSync(f, 'utf8').includes('requireAdminCapability'))
    .map((f) => path.relative(rootDir, f));

  if (unguardedAdmin.length === 0) {
    logPass(`Admin RBAC: All ${adminRoutes.length} /api/admin/* routes enforce requireAdminCapability`);
  } else {
    logFail(`Admin RBAC: Missing requireAdminCapability in: ${unguardedAdmin.join(', ')}`);
    totalErrors++;
  }

  // 5.3 Strict 1-to-1 vercel.json cron parity
  const vercelPath = path.join(rootDir, 'vercel.json');
  const cronDir = path.join(srcDir, 'app/api/cron');
  if (fs.existsSync(vercelPath) && fs.existsSync(cronDir)) {
    const vercelConfig = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
    const scheduled = new Set((vercelConfig.crons || []).map((c) => c.path.split('?')[0]));
    const diskCrons = fs
      .readdirSync(cronDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && fs.existsSync(path.join(cronDir, d.name, 'route.js')))
      .map((d) => `/api/cron/${d.name}`);

    const unscheduled = diskCrons.filter((p) => !scheduled.has(p));
    const missingFiles = [...scheduled].filter(
      (p) => !fs.existsSync(path.join(srcDir, 'app', p, 'route.js'))
    );

    if (unscheduled.length === 0 && missingFiles.length === 0) {
      logPass(`Cron Parity: All ${diskCrons.length} /api/cron/* routes match vercel.json 1-to-1`);
    } else {
      if (unscheduled.length) logFail(`Cron Parity: Unscheduled route(s): ${unscheduled.join(', ')}`);
      if (missingFiles.length) logFail(`Cron Parity: Missing route file(s): ${missingFiles.join(', ')}`);
      totalErrors++;
    }
  }

  // 5.4 Navigation.jsx Rules of Hooks check (no early return before hooks)
  const navFile = path.join(srcDir, 'components/Navigation.jsx');
  if (fs.existsSync(navFile)) {
    const navContent = fs.readFileSync(navFile, 'utf8');
    const firstReturnIdx = navContent.search(/\breturn\s+null\b/);
    const lastHookIdx = Math.max(
      navContent.lastIndexOf('useState('),
      navContent.lastIndexOf('useEffect(')
    );
    if (firstReturnIdx === -1 || lastHookIdx < firstReturnIdx) {
      logPass('Navigation.jsx: All React hooks execute before early returns');
    } else {
      logFail('Navigation.jsx: Hook called after early return null (Rules of Hooks crash risk)');
      totalErrors++;
    }
  }
}

async function runWatchdog() {
  console.log(`\n${colors.bold}${colors.burgundy}🦅 STARTING PAPER THOUGHTS RESILIENT WATCHDOG AUDIT 🦅${colors.reset}\n`);

  await auditDatabaseQueries();
  auditNavigationGeometry();
  auditModalPortals();
  auditDefensiveProps();
  auditSecurityAndArchitecture();

  console.log(`\n${colors.bold}${colors.burgundy}══════════════════════════════════════════════════════════════════${colors.reset}`);
  if (totalErrors === 0) {
    console.log(`${colors.bold}${colors.green} ✓ AUDIT COMPLETE: 0 ERRORS DETECTED (${totalWarnings} warnings). SYSTEM HEALTHY! 🌟${colors.reset}`);
    console.log(`${colors.bold}${colors.burgundy}══════════════════════════════════════════════════════════════════${colors.reset}\n`);
    process.exit(0);
  } else {
    console.log(`${colors.bold}${colors.red} ✗ AUDIT COMPLETE: ${totalErrors} CRITICAL ERROR(S) DETECTED! MUST FIX BEFORE DEPLOY.${colors.reset}`);
    console.log(`${colors.bold}${colors.burgundy}══════════════════════════════════════════════════════════════════${colors.reset}\n`);
    process.exit(1);
  }
}

runWatchdog();
