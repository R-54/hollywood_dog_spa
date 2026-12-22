/**
 * The booking calendar comes from `shared/schedule.ts`, which the chat assistant also uses, so
 * both offer the same days and times. This file adds what only the form needs.
 */
export { capitalize, getAvailableDays, LOCALE, type AvailableDay, type TimeSlot } from '../../../shared/schedule.ts';

/** Local calendar date as "YYYY-MM-DD" (`toISOString` would shift it to UTC). */
export const toDateValue = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
