/**
 * RFC 4180 CSV cell escaper with spreadsheet formula-injection protection.
 * Prefixes leading formula triggers (=, +, -, @, \t, \r — even after leading whitespace)
 * with a single quote so Excel / Google Sheets treat user-submitted text strictly as text.
 */
export function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const raw = String(val);
  const safe = /^[\s]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
