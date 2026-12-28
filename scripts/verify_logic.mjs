/**
 * Comprehensive Automated Verification Suite for Paper Thoughts
 * Tests DB schema/constraints, public /read/[id] & /patron auth rules,
 * Pirate Quest & Salon tipping transactions (ROLLBACK-safe), Leaderboard,
 * Full-manuscript AI Jury SQL, Vox bot persona, and Page Pirate rebrand.
 *
 * Run: node --env-file=.env.local scripts/verify_logic.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}:`, err.message || err);
    throw err;
  }
}

async function main() {
  console.log('\n🏴‍☠️ Running Paper Thoughts Comprehensive Verification Suite...\n');

  // 1. Schema & Nullable Checks
  await test('DB schema: submissions.cover_image_url, patron_contributions, submission_tips & nullable guest comments', async () => {
    const res = await pool.query(`
      SELECT table_name, column_name, is_nullable
      FROM information_schema.columns
      WHERE (table_name = 'submissions' AND column_name = 'cover_image_url')
         OR (table_name = 'submission_comments' AND column_name = 'user_id')
         OR (table_name = 'users' AND column_name = 'is_patron')
         OR table_name IN ('patron_contributions', 'submission_tips')
    `);
    const cols = res.rows;
    assert(cols.some((c) => c.table_name === 'submissions' && c.column_name === 'cover_image_url'), 'Missing submissions.cover_image_url');
    const scUser = cols.find((c) => c.table_name === 'submission_comments' && c.column_name === 'user_id');
    assert(scUser && scUser.is_nullable === 'YES', 'submission_comments.user_id must allow NULL for guest notes');
    assert(cols.some((c) => c.table_name === 'users' && c.column_name === 'is_patron'), 'Missing users.is_patron');
    assert(cols.some((c) => c.table_name === 'patron_contributions'), 'Missing patron_contributions');
    assert(cols.some((c) => c.table_name === 'submission_tips'), 'Missing submission_tips');
  });

  // 2. Auth Whitelist Verification
  await test('Auth config whitelists /patron, /read/*, /api/patron, /api/read/* and protects /dashboard', () => {
    const authSrc = fs.readFileSync(path.join(process.cwd(), 'src/auth.config.js'), 'utf8');
    assert(authSrc.includes("'/api/patron'"), 'Missing /api/patron whitelist in auth.config.js');
    assert(authSrc.includes("'/api/read'"), 'Missing /api/read whitelist in auth.config.js');
    assert(authSrc.includes("'/dashboard'"), 'Missing /dashboard protection in auth.config.js');
    assert(!authSrc.includes("nextUrl.pathname.startsWith('/read')"), '/read must remain publicly accessible');
  });

  // 3. Transactional Rollback Tests: Guest /read/[id] Comment, Custom 3-Leaf Tip, Patronage & Chapter Pools
  await test('Transactional integrity (ROLLBACK clean): guest comment, 3-leaf custom tip, patron gift & chapter_pools', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const cp = await client.query('SELECT id, current_leaves_balance, target_leaves_limit FROM chapter_pools LIMIT 1');
      assert(cp.rows.length >= 1, 'Expected at least 1 chapter pool row');

      const pair = await client.query(`
        SELECT s.id AS sub_id, s.author_id, u.id AS sender_id
        FROM submissions s
        CROSS JOIN users u
        WHERE s.author_id <> u.id
          AND s.batch_status IN ('active_batch', 'archived', 'queued')
        LIMIT 1
      `);
      assert(pair.rows.length === 1, 'Need at least one submission + second user for transactional test');
      const { sub_id, author_id, sender_id } = pair.rows[0];

      // Guest note (user_id = NULL)
      const guestIns = await client.query(
        `INSERT INTO submission_comments (submission_id, user_id, pen_name, content)
         VALUES ($1, NULL, $2, $3) RETURNING id, user_id, pen_name`,
        [sub_id, 'Guest Explorer', 'Loved the opening hook!']
      );
      assert.equal(guestIns.rows[0].user_id, null);
      assert.equal(guestIns.rows[0].pen_name, 'Guest Explorer');

      // Custom non-5-multiple tip (3 Leaves)
      await client.query(
        `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
         VALUES ($1, -3, 'tip_sent', 'Verify suite 3-leaf tip')`,
        [sender_id]
      );
      await client.query(
        `INSERT INTO submission_tips (submission_id, sender_id, recipient_id, amount, source, note)
         VALUES ($1, $2, $3, 3, 'salon', 'Great island!')`,
        [sub_id, sender_id, author_id]
      );

      // Anonymous Patron gift
      const patronIns = await client.query(
        `INSERT INTO patron_contributions (user_id, donor_name, donor_email, contribution_type, naira_amount, leaves_amount, note, is_anonymous)
         VALUES ($1, 'Hidden Benefactor', 'patron@example.com', 'leaves_donation', 0, 12, 'Keep writing', true)
         RETURNING id, is_anonymous`,
        [sender_id]
      );
      assert.equal(patronIns.rows[0].is_anonymous, true);

      await client.query('ROLLBACK');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });

  // 4. Full-Manuscript AI Jury & Gallery Sort SQL Checks
  await test('Full-manuscript AI Jury SQL & Gallery most_tipped sort SQL run cleanly', async () => {
    const gallery = await pool.query(`
      SELECT s.id, s.title, s.cover_image_url,
        COALESCE((SELECT SUM(st.amount)::int FROM submission_tips st WHERE st.submission_id = s.id), 0) AS "tipsReceived"
      FROM submissions s
      WHERE s.batch_status IN ('active_batch', 'archived')
      ORDER BY "tipsReceived" DESC, s.created_at DESC
      LIMIT 5
    `);
    assert(Array.isArray(gallery.rows), 'Gallery query should return rows');

    const shortlistSql = await pool.query(`
      SELECT s.id, s.title, COALESCE(s.body_text, '') AS full_text,
        COALESCE((SELECT COUNT(*)::int FROM submission_ratings sr WHERE sr.submission_id = s.id), 0) AS rating_count,
        COALESCE((SELECT SUM(st.amount)::int FROM submission_tips st WHERE st.submission_id = s.id), 0) AS tips_amount
      FROM submissions s
      JOIN users u ON u.id = s.author_id
      WHERE s.batch_status IN ('active_batch', 'archived')
      LIMIT 5
    `);
    assert(Array.isArray(shortlistSql.rows), 'Shortlist full_text SQL should return rows');
  });

  // 5. Vox Bot Persona, Commands & Moderator DB Roster Checks
  await test('Vox bot persona, Option A welcome, Pirate spotlight & Mod DB roster', async () => {
    const lore = await import('../src/lib/heraldLore.js');
    const welcome = await lore.getNewMemberGreeting({ phone: '2348012345678' });
    assert(/save my number as \*?Vox\*?/i.test(welcome), 'Welcome must say save my number as Vox');
    assert(!welcome.includes('The Panguin') && !welcome.includes('Herald'), 'Welcome must not use old bot names');

    const cmds = lore.formatCommandsDirectory();
    assert(cmds.includes('@Vox'), 'Commands directory must use @Vox');

    const spotlight = lore.getSubmissionSpotlight({
      title: 'The Salt Harbour',
      genre: 'Fiction',
      logline: 'A ship that sails only at dusk.',
      submissionId: 99,
    });
    assert(spotlight.includes('New Island Charted'), 'Spotlight must use Pirate New Island phrasing');
    assert(spotlight.includes('/read/99'), 'Spotlight must include public /read/99 share link');

    const modRows = await pool.query(`
      SELECT DISTINCT u.id, u.full_name, u.whatsapp
      FROM users u
      LEFT JOIN user_permissions up ON up.user_id = u.id
      LEFT JOIN permissions p ON p.id = up.permission_id
      LEFT JOIN crew_members cm ON cm.user_id = u.id
      WHERE u.whatsapp IS NOT NULL
        AND (
          p.permission_key IN ('community_manager', 'manage_chapter_events', 'moderate_submissions')
          OR cm.role IN ('lead', 'admin')
        )
    `);
    assert(modRows.rows.length >= 3, `Expected >= 3 moderators with WhatsApp in DB, got ${modRows.rows.length}`);
  });

  // 6. Page Pirate & Captain of the Paper Ship Rebrand + Shared Helper Checks
  await test('Page Pirate & Captain of the Paper Ship rebrand across UI files', () => {
    const checks = [
      ['src/app/dashboard/review/ReviewClient.js', 'The Page Pirate'],
      ['src/app/village/VillageClient.js', 'The Page Pirate'],
      ['src/app/leaderboard/LeaderboardClient.jsx', 'Captain of the Paper Ship'],
      ['src/lib/leaderboard.js', 'Captain of the Paper Ship'],
      ['src/app/dashboard/write/WriteClient.js', 'exportBroadsheetCard'],
      ['src/app/read/[id]/ReadPieceClient.jsx', 'exportBroadsheetCard'],
      ['src/components/Landing.jsx', '/patron'],
    ];
    for (const [relPath, token] of checks) {
      const content = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
      assert(content.includes(token), `Expected "${token}" inside ${relPath}`);
    }

    // Ensure zero leftover critique/double-blind/Inquisitor copy on primary user pages
    const cleanFiles = [
      'src/components/Landing.jsx',
      'src/app/dashboard/review/ReviewClient.js',
      'src/app/dashboard/write/WriteClient.js',
      'src/app/village/VillageClient.js',
      'src/app/village/page.js',
      'src/app/patron/PatronClient.jsx',
      'src/components/modals/ClubhouseCharterModal.jsx',
      'src/app/dashboard/DashboardClient.js',
    ];
    for (const relPath of cleanFiles) {
      const lines = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (/\/\/|\{\/\*|import |const |fetch\(|href=|reviewCount|isPoem/.test(line)) return;
        if (/\bcritiques?\b|\bdouble[- ]blind\b|\bInquisitors?\b/i.test(line)) {
          throw new Error(`Leftover copy in ${relPath}:${idx + 1} -> ${line.trim()}`);
        }
      });
    }

    // Security & dead-code checks
    const heraldSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/herald.js'), 'utf8');
    assert(!heraldSrc.includes('sendHeraldAdminAlert'), 'Dead sendHeraldAdminAlert export must be purged');
    const webhookSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/api/whatsapp/herald/webhook/route.js'), 'utf8');
    assert(webhookSrc.includes('providedKey !== secret') && webhookSrc.includes('body.instance !== expectedInstance'), 'Webhook must enforce exact secret equality & instance check');
  });

  // 7. Paper Buddies & Chapter Treasury DB Schema + Transactional Integrity (ROLLBACK-safe)
  await test('Paper Buddies & Chapter Treasury DB schema, manage_treasury permission & ROLLBACK transactions', async () => {
    const tablesRes = await pool.query(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_name IN (
        'paper_buddy_signups',
        'paper_buddy_groups',
        'paper_buddy_group_members',
        'chapter_treasury_settlements',
        'patron_contributions',
        'visitor_dwell_metrics'
      )
    `);
    const cols = tablesRes.rows;
    assert(cols.some((c) => c.table_name === 'paper_buddy_signups' && c.column_name === 'preferred_buddy_id'), 'Missing paper_buddy_signups');
    assert(cols.some((c) => c.table_name === 'paper_buddy_groups' && c.column_name === 'match_type'), 'Missing paper_buddy_groups');
    assert(cols.some((c) => c.table_name === 'paper_buddy_group_members' && c.column_name === 'finished_target_botm'), 'Missing paper_buddy_group_members');
    assert(cols.some((c) => c.table_name === 'chapter_treasury_settlements' && c.column_name === 'accountant_name'), 'Missing chapter_treasury_settlements');
    assert(cols.some((c) => c.table_name === 'patron_contributions' && c.column_name === 'chapter_id'), 'Missing patron_contributions.chapter_id');
    assert(cols.some((c) => c.table_name === 'patron_contributions' && c.column_name === 'leaves_settlement_id'), 'Missing patron_contributions.leaves_settlement_id');
    assert(cols.some((c) => c.table_name === 'visitor_dwell_metrics' && c.column_name === 'active_seconds'), 'Missing visitor_dwell_metrics.active_seconds');

    const permRes = await pool.query(`SELECT 1 FROM permissions WHERE permission_key = 'manage_treasury'`);
    assert.equal(permRes.rows.length, 1, 'manage_treasury permission must be seeded');

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const usersRes = await client.query('SELECT id, full_name FROM users ORDER BY id ASC LIMIT 3');
      assert(usersRes.rows.length >= 2, 'Need >= 2 users for transactional buddy/treasury check');
      const u1 = usersRes.rows[0];
      const u2 = usersRes.rows[1];

      const chRes = await client.query('SELECT id FROM chapters ORDER BY id ASC LIMIT 1');
      assert(chRes.rows.length === 1, 'Need at least 1 chapter');
      const chapterId = chRes.rows[0].id;

      // Test Paper Buddy signup + group + member creation (for isolated test month '2099-01')
      await client.query(
        `INSERT INTO paper_buddy_signups (user_id, target_month, preferred_buddy_id, status)
         VALUES ($1, '2099-01', $2, 'matched'), ($2, '2099-01', $1, 'matched')`,
        [u1.id, u2.id]
      );
      const grp = await client.query(
        `INSERT INTO paper_buddy_groups (cycle_month, match_type, chapter_matched)
         VALUES ('2099-01', 'mutual', TRUE) RETURNING id`
      );
      await client.query(
        `INSERT INTO paper_buddy_group_members (group_id, user_id, cycle_month)
         VALUES ($1, $2, '2099-01'), ($1, $3, '2099-01')`,
        [grp.rows[0].id, u1.id, u2.id]
      );

      // Test Chapter Contribution in Leaves + Accountant Settlement linking
      const contrib = await client.query(
        `INSERT INTO patron_contributions
           (user_id, donor_name, contribution_type, naira_amount, leaves_amount, chapter_id, contribution_month)
         VALUES ($1, $2, 'chapter_leaves', 0, 50, $3, '2099-01') RETURNING id`,
        [u1.id, u1.full_name || 'Test Reader', chapterId]
      );
      const settle = await client.query(
        `INSERT INTO chapter_treasury_settlements
           (chapter_id, cycle_month, leaves_redeemed, cash_equivalent_naira, accountant_name, settled_by_user_id)
         VALUES ($1, '2099-01', 50, 500, 'Test Accountant', $2) RETURNING id`,
        [chapterId, u1.id]
      );
      await client.query(
        `UPDATE patron_contributions SET leaves_settlement_id = $1, settled_at = NOW() WHERE id = $2`,
        [settle.rows[0].id, contrib.rows[0].id]
      );

      // Test visitor_dwell_metrics insert
      await client.query(
        `INSERT INTO visitor_dwell_metrics (is_member, route_group, route_path, active_seconds, max_scroll_pct)
         VALUES (FALSE, 'read_story', '/read/1', 145, 90)`
      );

      await client.query('ROLLBACK');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  });

  // 6. Living Anthology 2026-11 Draft Rollback & 2026-10 Live Integrity
  await test('Anthology 2026-11 is safely reverted to Draft with humanized notes while 2026-10 stays Published', async () => {
    const oct = await pool.query(
      `SELECT published, published_at FROM monthly_anthology_issues WHERE month_year = '2026-10'`
    );
    assert.equal(oct.rows[0]?.published, true, '2026-10 must stay published');
    assert(oct.rows[0]?.published_at, '2026-10 published_at must remain set');

    const nov = await pool.query(
      `SELECT id, display_title, curator_foreword, published, published_at
       FROM monthly_anthology_issues WHERE month_year = '2026-11'`
    );
    assert.equal(nov.rows.length, 1, 'Expected 2026-11 issue row');
    assert.equal(nov.rows[0].published, false, '2026-11 must be unpublished Draft');
    assert.equal(nov.rows[0].published_at, null, '2026-11 published_at must be NULL');
    assert(!nov.rows[0].display_title.includes('October'), '2026-11 display_title must not say October');

    const novTx = await pool.query(
      `SELECT id FROM leaf_transactions WHERE transaction_type = 'anthology_laurel' AND description LIKE '%(2026-11)%'`
    );
    assert.equal(novTx.rows.length, 0, 'All premature 2026-11 anthology_laurel transactions must be reverted');

    const novEntries = await pool.query(
      `SELECT submission_id, editor_citation FROM monthly_anthology_entries WHERE issue_id = $1`,
      [nov.rows[0].id]
    );
    assert.equal(novEntries.rows.length, 6, 'All 6 shortlisted 2026-11 entries must remain saved in Draft');
    for (const row of novEntries.rows) {
      assert(!/pulsates|masterclass|evocative|cadence|tapestry/i.test(row.editor_citation), `Stale cliché found in entry ${row.submission_id}`);
    }
  });

  console.log(`\n🎉 ALL ${passed} VERIFICATION SUITES PASSED CLEANLY!\n`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('\n💥 VERIFICATION SUITE FAILED:', err);
  await pool.end();
  process.exit(1);
});
