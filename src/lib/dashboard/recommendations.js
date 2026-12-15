/**
 * Pure dashboard helpers (zero server/DB/alias imports — directly unit-testable).
 */

/**
 * Saturday 12:00 AM batch cycle start calculator (UTC aligned).
 */
export function getLastSaturdayStart(nowInput = new Date()) {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const currentDay = now.getUTCDay();
  let daysSinceSaturday = currentDay - 6;
  if (daysSinceSaturday < 0) daysSinceSaturday += 7;

  const lastSaturday = new Date(now);
  lastSaturday.setUTCDate(now.getUTCDate() - daysSinceSaturday);
  lastSaturday.setUTCHours(0, 0, 0, 0);
  return lastSaturday;
}

/**
 * Selects up to 4 unpurchased books tailored by preferred genres,
 * past purchase genres, and featured/high-rated fallback.
 */
export function buildBookRecommendations(allBooks = [], orders = [], preferredGenres = []) {
  try {
    if (!Array.isArray(allBooks) || allBooks.length === 0) return [];

    const boughtItems = Array.isArray(orders)
      ? orders.flatMap((o) =>
          o.items && typeof o.items === 'string'
            ? o.items.split(',').map((i) => i.trim().toLowerCase()).filter(Boolean)
            : []
        )
      : [];
    const isBought = (book) =>
      boughtItems.some((bi) => (book.title || '').toLowerCase().includes(bi));
    const normalize = (g) => (g || '').trim().toLowerCase();
    const userGenres = (Array.isArray(preferredGenres) ? preferredGenres : []).map(normalize);

    let recommendations = [];
    if (userGenres.length > 0) {
      recommendations = allBooks
        .filter((b) => b.genre && userGenres.includes(normalize(b.genre)) && !isBought(b))
        .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
        .slice(0, 4);
    }

    if (recommendations.length < 4 && Array.isArray(orders) && orders.length > 0) {
      const boughtBooks = allBooks.filter(isBought);
      const favoriteGenres = [...new Set(boughtBooks.map((b) => normalize(b.genre)).filter(Boolean))];
      if (favoriteGenres.length > 0) {
        const purchaseBased = allBooks
          .filter(
            (b) =>
              b.genre &&
              favoriteGenres.includes(normalize(b.genre)) &&
              !isBought(b) &&
              !recommendations.some((r) => r.id === b.id)
          )
          .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
        recommendations = [...recommendations, ...purchaseBased].slice(0, 4);
      }
    }

    if (recommendations.length < 4) {
      const fallback = allBooks
        .filter((b) => (b.featured || (parseFloat(b.rating) || 0) >= 4.5) && !isBought(b))
        .filter((b) => !recommendations.some((r) => r.id === b.id))
        .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
      recommendations = [...recommendations, ...fallback].slice(0, 4);
    }

    return recommendations;
  } catch (err) {
    console.error('Dashboard recommendation engine error:', err);
    return [];
  }
}
