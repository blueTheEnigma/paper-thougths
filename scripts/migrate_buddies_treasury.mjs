/**
 * Idempotent Migration: Paper Buddies + Chapter Culture Fund & Treasury Settlements
 * Run: node --env-file=.env.local scripts/migrate_buddies_treasury.mjs
 */
import pg from 'pg';

const { Pool } = pg;

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set.');
  }

  const isLocal = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  const client = await pool.connect();
  try {
    console.log('Running Paper Buddies & Chapter Treasury migration...');
    await client.query('BEGIN');

    // 1. Seed permissions (including manage_treasury)
    await client.query(`
      INSERT INTO permissions (permission_key) VALUES
        ('manage_chapter_events'),
        ('view_sales_logs'),
        ('moderate_submissions'),
        ('community_manager'),
        ('manage_crucible'),
        ('manage_treasury')
      ON CONFLICT (permission_key) DO NOTHING;
    `);

    // 2. Paper Buddies tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS paper_buddy_signups (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        target_month VARCHAR(7) NOT NULL,
        qualifying_botm_id INT REFERENCES book_of_the_month(id) ON DELETE SET NULL,
        preferred_buddy_id INT REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(30) DEFAULT 'pending',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE (user_id, target_month)
      );

      CREATE TABLE IF NOT EXISTS paper_buddy_groups (
        id SERIAL PRIMARY KEY,
        cycle_month VARCHAR(7) NOT NULL,
        match_type VARCHAR(30) NOT NULL,
        chapter_matched BOOLEAN DEFAULT FALSE,
        target_botm_id INT REFERENCES book_of_the_month(id) ON DELETE SET NULL,
        completion_bonus_awarded BOOLEAN DEFAULT FALSE,
        bonus_awarded_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS paper_buddy_group_members (
        id SERIAL PRIMARY KEY,
        group_id INT NOT NULL REFERENCES paper_buddy_groups(id) ON DELETE CASCADE,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        cycle_month VARCHAR(7) NOT NULL,
        finished_target_botm BOOLEAN DEFAULT FALSE,
        finished_at TIMESTAMP WITH TIME ZONE,
        UNIQUE (group_id, user_id),
        UNIQUE (user_id, cycle_month)
      );
    `);

    // 3. Chapter Treasury Settlements & patron_contributions extensions
    await client.query(`
      CREATE TABLE IF NOT EXISTS chapter_treasury_settlements (
        id SERIAL PRIMARY KEY,
        chapter_id INT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
        cycle_month VARCHAR(7) NOT NULL,
        leaves_redeemed INT NOT NULL CHECK (leaves_redeemed > 0),
        cash_equivalent_naira INT NOT NULL CHECK (cash_equivalent_naira > 0),
        paystack_cash_snapshot INT NOT NULL DEFAULT 0,
        accountant_name VARCHAR(255) NOT NULL,
        payout_method VARCHAR(50) DEFAULT 'bank_transfer',
        payout_reference VARCHAR(120),
        notes TEXT,
        settled_by_user_id INT REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS patron_contributions (
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE SET NULL,
        donor_name VARCHAR(255) NOT NULL,
        donor_email VARCHAR(255),
        contribution_type VARCHAR(50) NOT NULL,
        naira_amount INT DEFAULT 0,
        leaves_amount INT DEFAULT 0,
        note TEXT,
        is_anonymous BOOLEAN DEFAULT FALSE,
        paystack_reference VARCHAR(120) UNIQUE,
        chapter_id INT REFERENCES chapters(id) ON DELETE SET NULL,
        contribution_month VARCHAR(7),
        leaves_settlement_id INT REFERENCES chapter_treasury_settlements(id) ON DELETE SET NULL,
        settled_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      ALTER TABLE patron_contributions ADD COLUMN IF NOT EXISTS chapter_id INT REFERENCES chapters(id) ON DELETE SET NULL;
      ALTER TABLE patron_contributions ADD COLUMN IF NOT EXISTS contribution_month VARCHAR(7);
      ALTER TABLE patron_contributions ADD COLUMN IF NOT EXISTS leaves_settlement_id INT REFERENCES chapter_treasury_settlements(id) ON DELETE SET NULL;
      ALTER TABLE patron_contributions ADD COLUMN IF NOT EXISTS settled_at TIMESTAMP WITH TIME ZONE;

      CREATE INDEX IF NOT EXISTS idx_patron_contributions_chapter_month ON patron_contributions(chapter_id, contribution_month);
      CREATE INDEX IF NOT EXISTS idx_paper_buddy_signups_month ON paper_buddy_signups(target_month, status);
      CREATE INDEX IF NOT EXISTS idx_paper_buddy_groups_month ON paper_buddy_groups(cycle_month);

      CREATE TABLE IF NOT EXISTS visitor_dwell_metrics (
        id SERIAL PRIMARY KEY,
        is_member BOOLEAN NOT NULL DEFAULT FALSE,
        route_group VARCHAR(64) NOT NULL,
        route_path VARCHAR(255) NOT NULL,
        active_seconds INT NOT NULL CHECK (active_seconds >= 0 AND active_seconds <= 7200),
        max_scroll_pct INT NOT NULL DEFAULT 0 CHECK (max_scroll_pct >= 0 AND max_scroll_pct <= 100),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_visitor_dwell_member_group ON visitor_dwell_metrics(is_member, route_group, created_at DESC);
    `);

    await client.query('COMMIT');
    console.log('Paper Buddies & Chapter Treasury migration completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
