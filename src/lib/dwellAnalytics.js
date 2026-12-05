import { Database } from './db.js';

let dwellSchemaEnsured = false;

export async function ensureDwellSchema() {
  if (dwellSchemaEnsured) return;
  const check = await Database.queryOne(`
    SELECT to_regclass('public.visitor_dwell_metrics') AS tbl
  `);
  if (check?.tbl) {
    dwellSchemaEnsured = true;
    return;
  }
  await Database.query(`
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
  dwellSchemaEnsured = true;
}

/**
 * Bucket raw paths into clean analytics groups.
 */
export function resolveRouteGroup(routePath = '/') {
  const clean = String(routePath || '/').split('?')[0].toLowerCase();
  if (clean === '/' || clean === '') return 'home';
  if (clean.startsWith('/read/')) return 'read_story';
  if (clean.startsWith('/anthology')) return 'anthology';
  if (clean.startsWith('/village')) return 'village';
  if (clean.startsWith('/events')) return 'events';
  if (clean.startsWith('/patron')) return 'patron';
  if (clean.startsWith('/discussion')) return 'discussion';
  if (clean.startsWith('/bookstore')) return 'bookstore';
  if (clean.startsWith('/leaderboard')) return 'leaderboard';
  if (clean.startsWith('/convince-me')) return 'convince_me';
  if (clean.startsWith('/zodiac')) return 'zodiac';
  if (clean.startsWith('/dashboard')) return 'dashboard';
  if (clean.startsWith('/admin') || clean.startsWith('/round-table')) return 'admin';
  return 'other';
}

export async function recordDwellMetric({
  isMember = false,
  routePath = '/',
  activeSeconds = 0,
  maxScrollPct = 0,
}) {
  await ensureDwellSchema();

  const cleanPath = String(routePath || '/').split('?')[0].slice(0, 250) || '/';
  const routeGroup = resolveRouteGroup(cleanPath);
  const secs = Math.min(7200, Math.max(0, Math.round(Number(activeSeconds) || 0)));
  const scroll = Math.min(100, Math.max(0, Math.round(Number(maxScrollPct) || 0)));

  // Ignore ultra-short 0–1s bounces/prefetches to keep averages meaningful
  if (secs < 2) {
    return { skipped: true };
  }

  await Database.query(
    `
    INSERT INTO visitor_dwell_metrics (is_member, route_group, route_path, active_seconds, max_scroll_pct)
    VALUES ($1, $2, $3, $4, $5)
    `,
    [Boolean(isMember), routeGroup, cleanPath, secs, scroll]
  );

  return { skipped: false, routeGroup, activeSeconds: secs, maxScrollPct: scroll };
}

/**
 * Aggregate non-member vs member dwell statistics (mean, p50 median, p75, scroll depth)
 * over the trailing 30 days.
 */
export async function getDwellAnalyticsSummary(days = 30) {
  await ensureDwellSchema();
  const windowDays = Math.min(90, Math.max(1, parseInt(days, 10) || 30));

  const overallRows = await Database.query(
    `
    SELECT
      is_member AS "isMember",
      COUNT(*)::int AS samples,
      ROUND(AVG(active_seconds))::int AS "meanSeconds",
      COALESCE(ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY active_seconds))::int, 0) AS "medianSeconds",
      COALESCE(ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY active_seconds))::int, 0) AS "p75Seconds",
      ROUND(AVG(max_scroll_pct))::int AS "meanScrollPct"
    FROM visitor_dwell_metrics
    WHERE created_at >= NOW() - ($1 || ' days')::interval
      AND route_group != 'admin'
    GROUP BY is_member
    `,
    [windowDays]
  );

  const byRouteRows = await Database.query(
    `
    SELECT
      route_group AS "routeGroup",
      COUNT(*)::int AS samples,
      ROUND(AVG(active_seconds))::int AS "meanSeconds",
      COALESCE(ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY active_seconds))::int, 0) AS "medianSeconds",
      COALESCE(ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY active_seconds))::int, 0) AS "p75Seconds",
      ROUND(AVG(max_scroll_pct))::int AS "meanScrollPct"
    FROM visitor_dwell_metrics
    WHERE is_member = FALSE
      AND created_at >= NOW() - ($1 || ' days')::interval
      AND route_group != 'admin'
    GROUP BY route_group
    ORDER BY samples DESC
    `,
    [windowDays]
  );

  const nonMemberOverall = overallRows.find((r) => !r.isMember) || {
    isMember: false,
    samples: 0,
    meanSeconds: 0,
    medianSeconds: 0,
    p75Seconds: 0,
    meanScrollPct: 0,
  };
  const memberOverall = overallRows.find((r) => r.isMember) || {
    isMember: true,
    samples: 0,
    meanSeconds: 0,
    medianSeconds: 0,
    p75Seconds: 0,
    meanScrollPct: 0,
  };

  return {
    windowDays,
    nonMember: nonMemberOverall,
    member: memberOverall,
    nonMemberByRoute: byRouteRows,
  };
}
