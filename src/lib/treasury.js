import { Database } from './db.js';
import { formatMonthLabel, getClubCycleMonthKey } from './paperBuddiesCore.js';

export const NAIRA_PER_LEAF = 10; // 50 Leaves = ₦500 (aligned with /api/leaves/purchase)
export const MIN_CHAPTER_NAIRA = 500;
export const MIN_CHAPTER_LEAVES = 50;
export const MONTHLY_CHAPTER_GOAL_NAIRA = 15000;

let treasurySchemaEnsured = false;

/**
 * Idempotently ensure Chapter Treasury & patron_contributions columns exist.
 * Checks catalog first to avoid taking DDL locks on hot cold-starts.
 */
export async function ensureTreasurySchema() {
  if (treasurySchemaEnsured) return;
  const check = await Database.queryOne(`
    SELECT
      to_regclass('public.chapter_treasury_settlements') AS settlements_tbl,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'patron_contributions' AND column_name = 'leaves_settlement_id'
      ) AS has_settlement_col
  `);
  if (check?.settlements_tbl && check?.has_settlement_col) {
    treasurySchemaEnsured = true;
    return;
  }
  await Database.query(`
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
  `);
  treasurySchemaEnsured = true;
}

/**
 * Public aggregate summary of Chapter Culture Fund progress for the current month.
 * Individual contribution amounts are never exposed publicly.
 */
export async function getChapterFundSummary(currentMonth = getClubCycleMonthKey(), userId = null) {
  await ensureTreasurySchema();

  const chaptersRows = await Database.query(`
    SELECT
      c.id,
      c.name,
      COALESCE(SUM(pc.naira_amount), 0)::int AS total_naira,
      COALESCE(SUM(pc.leaves_amount), 0)::int AS total_leaves,
      COUNT(DISTINCT COALESCE(pc.user_id::text, LOWER(NULLIF(TRIM(pc.donor_email), '')), 'anon-' || pc.id::text))::int AS contributor_count
    FROM chapters c
    LEFT JOIN patron_contributions pc
      ON pc.chapter_id = c.id
     AND pc.contribution_month = $1
     AND pc.contribution_type IN ('chapter_paystack', 'chapter_leaves')
    GROUP BY c.id, c.name
    ORDER BY
      CASE c.name
        WHEN 'Zaria (ABU)' THEN 1
        WHEN 'Kaduna' THEN 2
        WHEN 'Abuja' THEN 3
        ELSE 4
      END,
      c.name ASC
  `, [currentMonth]);

  const chapters = chaptersRows.map((row) => {
    const totalNaira = parseInt(row.total_naira || 0, 10);
    const totalLeaves = parseInt(row.total_leaves || 0, 10);
    const totalValueNaira = totalNaira + totalLeaves * NAIRA_PER_LEAF;
    return {
      id: Number(row.id),
      name: row.name,
      monthlyGoalNaira: MONTHLY_CHAPTER_GOAL_NAIRA,
      totalNaira,
      totalLeaves,
      totalValueNaira,
      contributorCount: parseInt(row.contributor_count || 0, 10),
    };
  });

  let userChapterStatus = null;
  if (userId) {
    const userRow = await Database.queryOne(
      `SELECT u.chapter_id, c.name AS chapter_name
       FROM users u
       LEFT JOIN chapters c ON c.id = u.chapter_id
       WHERE u.id = $1`,
      [userId]
    );
    const userContrib = await Database.queryOne(
      `SELECT COUNT(*)::int AS cnt,
              MAX(pc.chapter_id) AS last_chapter_id
       FROM patron_contributions pc
       WHERE pc.user_id = $1
         AND pc.contribution_month = $2
         AND pc.contribution_type IN ('chapter_paystack', 'chapter_leaves')`,
      [userId, currentMonth]
    );
    userChapterStatus = {
      chapterId: userRow?.chapter_id ? Number(userRow.chapter_id) : null,
      chapterName: userRow?.chapter_name || 'Other',
      contributedThisMonth: (userContrib?.cnt || 0) > 0,
      contributionCountThisMonth: userContrib?.cnt || 0,
    };
  }

  return {
    currentMonth,
    currentMonthLabel: formatMonthLabel(currentMonth),
    nairaPerLeaf: NAIRA_PER_LEAF,
    minNaira: MIN_CHAPTER_NAIRA,
    minLeaves: MIN_CHAPTER_LEAVES,
    chapters,
    userChapterStatus,
  };
}

/**
 * Build thorough Admin Treasury ledger for Treasurer & Superadmin.
 */
export async function getAdminTreasuryReport({ cycleMonth = getClubCycleMonthKey(), chapterId = null } = {}) {
  await ensureTreasurySchema();

  const monthsRows = await Database.query(`
    SELECT DISTINCT contribution_month AS month_key
    FROM patron_contributions
    WHERE contribution_month IS NOT NULL
    ORDER BY contribution_month DESC
  `);
  const currentMonth = getClubCycleMonthKey();
  const monthSet = new Set([currentMonth, ...monthsRows.map((m) => m.month_key)]);
  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  const perChapterRows = await Database.query(
    `
    SELECT
      c.id AS chapter_id,
      c.name AS chapter_name,
      COALESCE(SUM(CASE WHEN pc.contribution_type = 'chapter_paystack' THEN pc.naira_amount ELSE 0 END), 0)::int AS paystack_naira,
      COALESCE(SUM(CASE WHEN pc.contribution_type = 'chapter_leaves' THEN pc.leaves_amount ELSE 0 END), 0)::int AS total_leaves,
      COALESCE(SUM(CASE WHEN pc.contribution_type = 'chapter_leaves' AND pc.leaves_settlement_id IS NULL THEN pc.leaves_amount ELSE 0 END), 0)::int AS unredeemed_leaves,
      COALESCE(SUM(CASE WHEN pc.contribution_type = 'chapter_leaves' AND pc.leaves_settlement_id IS NOT NULL THEN pc.leaves_amount ELSE 0 END), 0)::int AS redeemed_leaves,
      COUNT(DISTINCT CASE WHEN pc.id IS NOT NULL THEN COALESCE(pc.user_id::text, LOWER(NULLIF(TRIM(pc.donor_email), '')), 'anon-' || pc.id::text) END)::int AS contributor_count,
      COUNT(pc.id)::int AS contribution_count
    FROM chapters c
    LEFT JOIN patron_contributions pc
      ON pc.chapter_id = c.id
     AND pc.contribution_month = $1
     AND pc.contribution_type IN ('chapter_paystack', 'chapter_leaves')
    GROUP BY c.id, c.name
    ORDER BY
      CASE c.name
        WHEN 'Zaria (ABU)' THEN 1
        WHEN 'Kaduna' THEN 2
        WHEN 'Abuja' THEN 3
        ELSE 4
      END,
      c.name ASC
    `,
    [cycleMonth]
  );

  const chapters = perChapterRows.map((r) => {
    const paystackNaira = parseInt(r.paystack_naira || 0, 10);
    const totalLeaves = parseInt(r.total_leaves || 0, 10);
    const unredeemedLeaves = parseInt(r.unredeemed_leaves || 0, 10);
    const redeemedLeaves = parseInt(r.redeemed_leaves || 0, 10);
    const totalLeavesNaira = totalLeaves * NAIRA_PER_LEAF;
    const unredeemedNaira = unredeemedLeaves * NAIRA_PER_LEAF;
    const redeemedNaira = redeemedLeaves * NAIRA_PER_LEAF;
    return {
      chapterId: Number(r.chapter_id),
      chapterName: r.chapter_name,
      paystackNaira,
      totalLeaves,
      totalLeavesNaira,
      unredeemedLeaves,
      unredeemedNaira,
      redeemedLeaves,
      redeemedNaira,
      combinedValueNaira: paystackNaira + totalLeavesNaira,
      contributorCount: parseInt(r.contributor_count || 0, 10),
      contributionCount: parseInt(r.contribution_count || 0, 10),
    };
  });

  const totals = chapters.reduce(
    (acc, ch) => {
      acc.totalPaystackNaira += ch.paystackNaira;
      acc.totalLeaves += ch.totalLeaves;
      acc.totalLeavesNaira += ch.totalLeavesNaira;
      acc.unredeemedLeaves += ch.unredeemedLeaves;
      acc.unredeemedLeavesNaira += ch.unredeemedNaira;
      acc.redeemedLeaves += ch.redeemedLeaves;
      acc.redeemedLeavesNaira += ch.redeemedNaira;
      acc.combinedCultureFundNaira += ch.combinedValueNaira;
      acc.totalContributions += ch.contributionCount;
      return acc;
    },
    {
      totalPaystackNaira: 0,
      totalLeaves: 0,
      totalLeavesNaira: 0,
      unredeemedLeaves: 0,
      unredeemedLeavesNaira: 0,
      redeemedLeaves: 0,
      redeemedLeavesNaira: 0,
      combinedCultureFundNaira: 0,
      totalContributions: 0,
    }
  );

  const ledgerParams = [cycleMonth];
  let chapterFilterSql = '';
  if (chapterId) {
    ledgerParams.push(Number(chapterId));
    chapterFilterSql = `AND pc.chapter_id = $${ledgerParams.length}`;
  }

  const ledgerRows = await Database.query(
    `
    SELECT
      pc.id,
      pc.user_id AS "userId",
      pc.donor_name AS "donorName",
      pc.donor_email AS "donorEmail",
      u.full_name AS "memberName",
      u.alias AS "memberAlias",
      u.lk_id AS "memberLkId",
      pc.chapter_id AS "chapterId",
      c.name AS "chapterName",
      pc.contribution_month AS "contributionMonth",
      pc.contribution_type AS "contributionType",
      pc.naira_amount AS "nairaAmount",
      pc.leaves_amount AS "leavesAmount",
      pc.note,
      pc.is_anonymous AS "isAnonymous",
      pc.paystack_reference AS "paystackReference",
      pc.leaves_settlement_id AS "leavesSettlementId",
      pc.settled_at AS "settledAt",
      pc.created_at AS "createdAt"
    FROM patron_contributions pc
    LEFT JOIN users u ON u.id = pc.user_id
    LEFT JOIN chapters c ON c.id = pc.chapter_id
    WHERE pc.contribution_month = $1
      AND pc.contribution_type IN ('chapter_paystack', 'chapter_leaves')
      ${chapterFilterSql}
    ORDER BY pc.created_at DESC
    `,
    ledgerParams
  );

  const ledger = ledgerRows.map((row) => ({
    ...row,
    nairaAmount: parseInt(row.nairaAmount || 0, 10),
    leavesAmount: parseInt(row.leavesAmount || 0, 10),
    cashEquivalentNaira:
      row.contributionType === 'chapter_leaves'
        ? parseInt(row.leavesAmount || 0, 10) * NAIRA_PER_LEAF
        : parseInt(row.nairaAmount || 0, 10),
  }));

  const settlements = await Database.query(
    `
    SELECT
      s.id,
      s.chapter_id AS "chapterId",
      c.name AS "chapterName",
      s.cycle_month AS "cycleMonth",
      s.leaves_redeemed AS "leavesRedeemed",
      s.cash_equivalent_naira AS "cashEquivalentNaira",
      s.paystack_cash_snapshot AS "paystackCashSnapshot",
      s.accountant_name AS "accountantName",
      s.payout_method AS "payoutMethod",
      s.payout_reference AS "payoutReference",
      s.notes,
      s.created_at AS "createdAt",
      u.full_name AS "settledByName"
    FROM chapter_treasury_settlements s
    JOIN chapters c ON c.id = s.chapter_id
    LEFT JOIN users u ON u.id = s.settled_by_user_id
    ORDER BY s.created_at DESC
    LIMIT 50
    `
  );

  return {
    cycleMonth,
    cycleLabel: formatMonthLabel(cycleMonth),
    availableMonths,
    nairaPerLeaf: NAIRA_PER_LEAF,
    totals,
    chapters,
    ledger,
    settlements,
  };
}

/**
 * Atomically redeem all unredeemed chapter Leaves for a given (chapterId, cycleMonth)
 * and record the cash payout made to the Chapter Accountant.
 */
export async function redeemChapterLeaves({
  chapterId,
  cycleMonth,
  accountantName,
  payoutMethod = 'bank_transfer',
  payoutReference = null,
  notes = null,
  settledByUserId,
}) {
  await ensureTreasurySchema();

  const cleanChapterId = parseInt(chapterId, 10);
  if (!Number.isInteger(cleanChapterId) || cleanChapterId <= 0) {
    throw new Error('Valid chapterId is required.');
  }
  if (!/^\d{4}-\d{2}$/.test(cycleMonth || '')) {
    throw new Error('Valid cycleMonth (YYYY-MM) is required.');
  }
  const cleanAccountant = typeof accountantName === 'string' ? accountantName.trim() : '';
  if (!cleanAccountant) {
    throw new Error('Chapter Accountant name is required.');
  }

  return Database.transaction(async (client) => {
    // Lock unredeemed leaf contributions for this chapter + month
    const unredeemedRes = await client.query(
      `
      SELECT id, leaves_amount
      FROM patron_contributions
      WHERE chapter_id = $1
        AND contribution_month = $2
        AND contribution_type = 'chapter_leaves'
        AND leaves_amount > 0
        AND leaves_settlement_id IS NULL
      FOR UPDATE
      `,
      [cleanChapterId, cycleMonth]
    );

    if (unredeemedRes.rows.length === 0) {
      throw new Error('No unredeemed Paper Leaves remain for this chapter and month.');
    }

    const totalLeavesToRedeem = unredeemedRes.rows.reduce(
      (sum, row) => sum + parseInt(row.leaves_amount || 0, 10),
      0
    );
    const cashEquivalentNaira = totalLeavesToRedeem * NAIRA_PER_LEAF;

    const paystackSnapRes = await client.query(
      `
      SELECT COALESCE(SUM(naira_amount), 0)::int AS total_paystack
      FROM patron_contributions
      WHERE chapter_id = $1
        AND contribution_month = $2
        AND contribution_type = 'chapter_paystack'
      `,
      [cleanChapterId, cycleMonth]
    );
    const paystackSnapshot = parseInt(paystackSnapRes.rows[0]?.total_paystack || 0, 10);

    const settlementRes = await client.query(
      `
      INSERT INTO chapter_treasury_settlements (
        chapter_id, cycle_month, leaves_redeemed, cash_equivalent_naira,
        paystack_cash_snapshot, accountant_name, payout_method, payout_reference,
        notes, settled_by_user_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at AS "createdAt"
      `,
      [
        cleanChapterId,
        cycleMonth,
        totalLeavesToRedeem,
        cashEquivalentNaira,
        paystackSnapshot,
        cleanAccountant.slice(0, 200),
        payoutMethod || 'bank_transfer',
        payoutReference ? String(payoutReference).trim().slice(0, 120) : null,
        notes ? String(notes).trim().slice(0, 500) : null,
        settledByUserId || null,
      ]
    );

    const settlementId = settlementRes.rows[0].id;
    const contribIds = unredeemedRes.rows.map((r) => r.id);

    await client.query(
      `
      UPDATE patron_contributions
      SET leaves_settlement_id = $1,
          settled_at = NOW()
      WHERE id = ANY($2::int[])
      `,
      [settlementId, contribIds]
    );

    return {
      settlementId,
      chapterId: cleanChapterId,
      cycleMonth,
      leavesRedeemed: totalLeavesToRedeem,
      cashEquivalentNaira,
      contributionsSettled: contribIds.length,
    };
  });
}
