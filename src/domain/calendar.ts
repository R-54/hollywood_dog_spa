/**
 * Calendar-date helpers. A calendar date is a "YYYY-MM-DD" string with no time zone. The math
 * runs on UTC dates, so it gives the same answer on any machine and across DST changes.
 */

export type CalendarDate = { year: number; month: number; day: number };

/** "YYYY-MM-DD" for a calendar date (`month` is 1–12). */
export const formatDateValue = ({ year, month, day }: CalendarDate) =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** "YYYY-MM-DD" for a `Date`'s day in the browser's time zone (`toISOString` would shift it to UTC). */
export const toDateValue = (date: Date) =>
  formatDateValue({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });

const DATE_VALUE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD". Returns null when the text isn't a real calendar date. */
export function parseDateValue(value: string): CalendarDate | null {
  const match = DATE_VALUE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { year, month, day };
}

/** The UTC midnight of a calendar date, for formatting with `timeZone: 'UTC'`. */
export const toUtcDate = ({ year, month, day }: CalendarDate) => new Date(Date.UTC(year, month - 1, day));

const fromUtcDate = (date: Date): CalendarDate => ({
  year: date.getUTCFullYear(),
  month: date.getUTCMonth() + 1,
  day: date.getUTCDate(),
});

/** The calendar date `days` after (or before, if negative) the given one. */
export const addDays = (date: CalendarDate, days: number) =>
  fromUtcDate(new Date(Date.UTC(date.year, date.month - 1, date.day + days)));

/** Day of the week, 0 = Sunday. */
export const weekdayOf = (date: CalendarDate) => toUtcDate(date).getUTCDay();

/** Number of days in a month (`month` is 1–12). */
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
