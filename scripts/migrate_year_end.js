/**
 * Idempotent migration script for Paper Thoughts 2026 Year-End Suite:
 * - seasonal_event_settings
 * - year_end_survey_responses
 * - year_end_survey_completions
 * - founder_letters
 * - year_end_email_dispatches
 *
 * Run with: node scripts/migrate_year_end.js
 */
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

let databaseUrl = process.env.DATABASE_URL;
const envPath = path.join(__dirname, '../.env.local');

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

if (!databaseUrl) {
  console.error('❌ DATABASE_URL not found in environment or .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS seasonal_event_settings (
    event_key VARCHAR(50) PRIMARY KEY,
    snow_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    snow_ends_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT '2027-01-10T23:59:59+01:00',
    survey_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    survey_ends_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT '2026-12-27T23:59:59+01:00',
    survey_reward_leaves INT NOT NULL DEFAULT 20,
    updated_by_user_id INT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO seasonal_event_settings (event_key, snow_enabled, snow_ends_at, survey_enabled, survey_ends_at, survey_reward_leaves)
VALUES ('year_end_2026', TRUE, '2027-01-10T23:59:59+01:00', TRUE, '2026-12-27T23:59:59+01:00', 20)
ON CONFLICT (event_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS year_end_survey_responses (
    id SERIAL PRIMARY KEY,
    survey_slug VARCHAR(50) NOT NULL DEFAULT '2026-reset',
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    respondent_label VARCHAR(255),
    location VARCHAR(80) NOT NULL,
    activity_level VARCHAR(80) NOT NULL,
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ye_survey_responses_slug ON year_end_survey_responses(survey_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS year_end_survey_completions (
    id SERIAL PRIMARY KEY,
    survey_slug VARCHAR(50) NOT NULL DEFAULT '2026-reset',
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leaves_awarded INT NOT NULL DEFAULT 0,
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (survey_slug, user_id)
);

CREATE TABLE IF NOT EXISTS founder_letters (
    id SERIAL PRIMARY KEY,
    year INT NOT NULL,
    recipient_user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    salutation VARCHAR(150) NOT NULL DEFAULT 'Dear Friend,',
    letter_body TEXT NOT NULL,
    sign_off VARCHAR(150) NOT NULL DEFAULT 'With warmth and gratitude,',
    author_signature VARCHAR(150) NOT NULL DEFAULT 'Paper Thoughts',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    opened_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    created_by_user_id INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (year, recipient_user_id)
);

CREATE INDEX IF NOT EXISTS idx_founder_letters_recipient ON founder_letters(recipient_user_id, year DESC);

CREATE TABLE IF NOT EXISTS year_end_email_dispatches (
    id SERIAL PRIMARY KEY,
    campaign_key VARCHAR(80) NOT NULL,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    provider VARCHAR(30),
    message_id VARCHAR(255),
    status VARCHAR(30) NOT NULL DEFAULT 'sent',
    error_message TEXT,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (campaign_key, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ye_email_dispatches_campaign ON year_end_email_dispatches(campaign_key, status);
`;

async function run() {
  try {
    console.log('❄️  Running Paper Thoughts Year-End Suite migration...');
    await pool.query(MIGRATION_SQL);
    const check = await pool.query(`SELECT * FROM seasonal_event_settings WHERE event_key = 'year_end_2026'`);
    console.log('✅ Migration complete! Seeded seasonal settings:', check.rows[0]);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
