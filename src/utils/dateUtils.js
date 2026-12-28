// Timezone-safe date-only utilities (YYYY-MM-DD)

/**
 * Formats a local Date object to YYYY-MM-DD without UTC shift.
 */
export function toDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns today's date as YYYY-MM-DD in local time.
 */
export function todayStr() {
  return toDateStr(new Date());
}

/**
 * Parses YYYY-MM-DD safely to a local Date at 00:00:00.
 */
export function parseDateStr(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

/**
 * Validates that a string is a valid YYYY-MM-DD date.
 */
export function isValidDateStr(dateStr) {
  return parseDateStr(dateStr) !== null;
}

/**
 * Adds `days` calendar days to a YYYY-MM-DD string.
 */
export function addDays(dateStr, days) {
  const d = parseDateStr(dateStr);
  if (!d) return dateStr;
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

/**
 * Compares two YYYY-MM-DD strings. Returns <0, 0, or >0.
 */
export function compareDates(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Validates that startDate and endDate are valid YYYY-MM-DD strings and endDate > startDate.
 */
export function validateDateRange(startDate, endDate) {
  if (!isValidDateStr(startDate)) {
    return { valid: false, error: 'La fecha de salida no es válida.' };
  }
  if (!isValidDateStr(endDate)) {
    return { valid: false, error: 'La fecha de devolución no es válida.' };
  }
  if (endDate <= startDate) {
    return {
      valid: false,
      error: 'La fecha de devolución debe ser posterior a la fecha de salida.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Half-open interval overlap check: [s1, e1) and [s2, e2)
 * Adjacent intervals like [2026-05-01, 2026-05-05) and [2026-05-05, 2026-05-08) do NOT overlap.
 */
export function intervalsOverlap(s1, e1, s2, e2) {
  return s1 < e2 && s2 < e1;
}

/**
 * Formats YYYY-MM-DD to dd/mm/yyyy for display.
 */
export function formatDateDisplay(dateStr) {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return dateStr;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Formats ISO timestamp to dd/mm/yyyy HH:mm for display.
 */
export function formatDateTimeDisplay(isoStr) {
  if (!isoStr) return '—';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d}/${m}/${y} ${hh}:${mm}`;
}

/**
 * Difference in calendar days (b - a).
 */
export function diffDays(aStr, bStr) {
  const a = parseDateStr(aStr);
  const b = parseDateStr(bStr);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
