/**
 * Pure validation & cycle helpers for the Evergreen Community Book Bank.
 * Zero Next.js / DB imports so Node .mjs unit tests can import directly.
 */

export const MAX_OPEN_ENTRIES_PER_USER = 3;

export const BOOK_BANK_GENRES = [
  'Literary Fiction',
  'African Literature',
  'Sci-Fi & Fantasy',
  'Mystery & Thriller',
  'Historical',
  'Non-Fiction & Memoir',
  'Philosophy & Classics',
  'Poetry & Essays',
];

export const BOOK_BANK_STATUSES = ['open', 'shortlisted', 'read'];

export function validateBookBankSubmission({ title, author, reason, genreTag } = {}) {
  const cleanTitle = typeof title === 'string' ? title.trim().replace(/\s+/g, ' ') : '';
  const cleanAuthor = typeof author === 'string' ? author.trim().replace(/\s+/g, ' ') : '';
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  const rawGenre = typeof genreTag === 'string' ? genreTag.trim() : '';

  if (cleanTitle.length < 2 || cleanTitle.length > 200) {
    return { error: 'Book title must be between 2 and 200 characters.' };
  }
  if (cleanAuthor.length < 2 || cleanAuthor.length > 150) {
    return { error: 'Author name must be between 2 and 150 characters.' };
  }
  if (cleanReason.length < 10 || cleanReason.length > 420) {
    return { error: 'Please share a brief reason (10 to 420 characters) why we should read this.' };
  }

  let cleanGenre = null;
  if (rawGenre) {
    if (!BOOK_BANK_GENRES.includes(rawGenre)) {
      return { error: 'Invalid genre tag selected.' };
    }
    cleanGenre = rawGenre;
  }

  return {
    title: cleanTitle,
    author: cleanAuthor,
    reason: cleanReason,
    genreTag: cleanGenre,
  };
}

export function validateBookBankStatus(status) {
  const clean = typeof status === 'string' ? status.trim().toLowerCase() : '';
  return BOOK_BANK_STATUSES.includes(clean) ? clean : null;
}

export function getActiveSelectionMonthYear(now = new Date()) {
  const day = now.getDate();
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  if (day <= 4) {
    return `${months[now.getMonth()]} ${now.getFullYear()}`;
  }
  let nextMonth = now.getMonth() + 1;
  let nextYear = now.getFullYear();
  if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }
  return `${months[nextMonth]} ${nextYear}`;
}
