/**
 * Helpers for Postgres `date` columns, which hold plain calendar days ('YYYY-MM-DD')
 * with no time zone. Always convert using the device's LOCAL date parts:
 * `toISOString()` and `new Date('YYYY-MM-DD')` both use UTC and can shift the day.
 */

/** Local Date -> 'YYYY-MM-DD'. */
export function toDateOnly(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 'YYYY-MM-DD' -> local Date at midnight. */
export function parseDateOnly(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The user's local "today" as 'YYYY-MM-DD'. */
export function todayDateOnly() {
  return toDateOnly(new Date());
}

/** 'YYYY-MM-DD' -> e.g. "Dec 17, 2026" in the device's locale. */
export function formatDateOnly(value: string) {
  return parseDateOnly(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Today as e.g. "Thursday, Dec 18" in the device's locale. */
export function formatTodayLong() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

/** 'YYYY-MM-DD' -> its month, e.g. '2026-12', for grouping. */
export function monthOf(value: string) {
  return value.slice(0, 7);
}

/** '2026-12' -> "December" this year, "December 2025" for earlier years. */
export function formatMonthHeading(month: string) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    ...(y === new Date().getFullYear() ? {} : { year: 'numeric' }),
  });
}

/** 'YYYY-MM-DD' -> "Thursday, Dec 18" this year, "Saturday, Dec 13, 2025" otherwise. */
export function formatDateOnlyLong(value: string) {
  const date = parseDateOnly(value);
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
  });
}
