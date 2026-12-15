/**
 * Pure server-side Bookstore order pricing engine (zero Next/DB imports — directly unit-testable).
 * Authoritatively computes subtotal, tier discount, leaves value, and Paystack cash total
 * from live catalog books so tampered client prices/totals can never produce free books.
 */
export const ORDER_NAIRA_PER_LEAF = 10;

export function computeOrderPricing({
  catalogBooks,
  requestedItems,
  milestoneTokens = 0,
  leavesRequested = 0,
}) {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return { error: 'Order must contain at least one book.' };
  }

  const byId = new Map();
  const byTitle = new Map();
  for (const book of catalogBooks || []) {
    if (book.id !== undefined && book.id !== null) byId.set(String(book.id), book);
    if (book.title) byTitle.set(book.title.trim().toLowerCase(), book);
  }

  const resolvedBooks = [];
  for (const item of requestedItems) {
    const qty = Math.max(1, Math.min(20, parseInt(item?.quantity || 1, 10) || 1));
    const match =
      (item?.id !== undefined && byId.get(String(item.id))) ||
      (typeof item?.title === 'string' && byTitle.get(item.title.trim().toLowerCase())) ||
      null;

    if (!match) {
      return {
        error: `Unknown catalog item: "${String(item?.title || item?.id || 'item').slice(0, 80)}".`,
      };
    }
    if (String(match.status || '').toUpperCase() === 'SOLD OUT') {
      return { error: `"${match.title}" is currently sold out.` };
    }
    const unitPrice = parseInt(match.price, 10);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { error: `Invalid catalog price for "${match.title}".` };
    }
    for (let i = 0; i < qty; i++) {
      resolvedBooks.push({ id: match.id, title: match.title, price: unitPrice });
    }
  }

  const subtotal = resolvedBooks.reduce((sum, b) => sum + b.price, 0);
  const tokens = parseFloat(milestoneTokens || 0);
  const discountPercent = tokens >= 10 ? 0.05 : 0;
  const tierDiscount = Math.round(subtotal * discountPercent);
  const afterTierTotal = Math.max(0, subtotal - tierDiscount);

  const parsedLeaves = parseInt(leavesRequested || 0, 10);
  if (!Number.isInteger(parsedLeaves) || parsedLeaves < 0) {
    return { error: 'Invalid Paper Leaves amount.' };
  }
  const maxLeavesAllowed = Math.floor(afterTierTotal / ORDER_NAIRA_PER_LEAF);
  if (parsedLeaves > maxLeavesAllowed) {
    return { error: `Leaves applied (${parsedLeaves}) exceed order value.` };
  }

  const leavesValueNaira = parsedLeaves * ORDER_NAIRA_PER_LEAF;
  const finalTotal = Math.max(0, afterTierTotal - leavesValueNaira);

  return {
    resolvedBooks,
    itemsText: resolvedBooks.map((b) => b.title).join(', '),
    subtotal,
    discount: tierDiscount,
    leaves: parsedLeaves,
    finalTotal,
  };
}
