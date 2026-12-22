import { addDays, formatDateValue, parseDateValue, weekdayOf, type CalendarDate } from './calendar.ts';

/**
 * Days the salon is closed. Both the booking form and the chat assistant skip them.
 *
 * Edit this file to change them:
 * - `HOLIDAY_RULES` repeat every year (or every few years).
 * - `EXTRA_CLOSED_DATES` closes single dates, such as vacations or a day of maintenance.
 * - `EXTRA_OPEN_DATES` opens on a date a rule would close.
 *
 * Months are 1–12 and weekdays 0–6 (0 = Sunday).
 */
export type HolidayRule =
  /** The same date every year. */
  | { kind: 'fixed'; name: string; month: number; day: number }
  /** The `nth` (1 = first) `weekday` of the month, such as "the third Monday of March". */
  | { kind: 'nthWeekday'; name: string; month: number; weekday: number; nth: number }
  /** A number of days from Easter Sunday: −3 is Holy Thursday, −2 is Good Friday. */
  | { kind: 'easterOffset'; name: string; days: number }
  /** The same date every `every` years, counting from `fromYear`. */
  | { kind: 'everyNYears'; name: string; month: number; day: number; every: number; fromYear: number };

export const HOLIDAY_RULES: readonly HolidayRule[] = [
  // Official days off (Ley Federal del Trabajo, art. 74).
  { kind: 'fixed', name: 'Año Nuevo', month: 1, day: 1 },
  { kind: 'nthWeekday', name: 'Día de la Constitución', month: 2, weekday: 1, nth: 1 },
  { kind: 'nthWeekday', name: 'Natalicio de Benito Juárez', month: 3, weekday: 1, nth: 3 },
  { kind: 'fixed', name: 'Día del Trabajo', month: 5, day: 1 },
  { kind: 'fixed', name: 'Día de la Independencia', month: 9, day: 16 },
  // Presidential inauguration: every six years (2024, 2030, ...).
  { kind: 'everyNYears', name: 'Transmisión del Poder Ejecutivo', month: 10, day: 1, every: 6, fromYear: 2024 },
  { kind: 'nthWeekday', name: 'Día de la Revolución', month: 11, weekday: 1, nth: 3 },
  { kind: 'fixed', name: 'Navidad', month: 12, day: 25 },

  // Not official days off, but many businesses close. Delete any the salon opens on.
  { kind: 'easterOffset', name: 'Jueves Santo', days: -3 },
  { kind: 'easterOffset', name: 'Viernes Santo', days: -2 },
  { kind: 'fixed', name: 'Día de Muertos', month: 11, day: 2 },
  { kind: 'fixed', name: 'Día de la Virgen de Guadalupe', month: 12, day: 12 },
];

/** Single dates the salon is closed, as "YYYY-MM-DD". Example: `{ date: '2027-01-02', name: 'Vacaciones' }`. */
export const EXTRA_CLOSED_DATES: readonly { date: string; name: string }[] = [];

/** Single dates the salon opens even though a rule above closes it, as "YYYY-MM-DD". */
export const EXTRA_OPEN_DATES: readonly string[] = [];

/** Easter Sunday of a year (Gregorian calendar, anonymous algorithm). */
export function easterSunday(year: number): CalendarDate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}

/** The date a rule falls on in a year, or null when it doesn't apply that year. */
function ruleDate(rule: HolidayRule, year: number): CalendarDate | null {
  switch (rule.kind) {
    case 'fixed':
      return { year, month: rule.month, day: rule.day };
    case 'nthWeekday': {
      const first = { year, month: rule.month, day: 1 };
      const offset = (rule.weekday - weekdayOf(first) + 7) % 7;
      return { year, month: rule.month, day: 1 + offset + (rule.nth - 1) * 7 };
    }
    case 'easterOffset':
      return addDays(easterSunday(year), rule.days);
    case 'everyNYears':
      return year >= rule.fromYear && (year - rule.fromYear) % rule.every === 0
        ? { year, month: rule.month, day: rule.day }
        : null;
  }
}

type HolidaySource = {
  rules: readonly HolidayRule[];
  extraClosed: readonly { date: string; name: string }[];
  extraOpen: readonly string[];
};

const CONFIGURED: HolidaySource = {
  rules: HOLIDAY_RULES,
  extraClosed: EXTRA_CLOSED_DATES,
  extraOpen: EXTRA_OPEN_DATES,
};

/**
 * The name of the holiday on a "YYYY-MM-DD" date, or null when the salon is not closed for one.
 * `source` defaults to the lists above; tests pass their own.
 */
export function getHoliday(dateValue: string, source: HolidaySource = CONFIGURED): string | null {
  const date = parseDateValue(dateValue);
  if (!date || source.extraOpen.includes(dateValue)) return null;

  const extra = source.extraClosed.find((entry) => entry.date === dateValue);
  if (extra) return extra.name;

  const rule = source.rules.find((candidate) => {
    const match = ruleDate(candidate, date.year);
    return match !== null && formatDateValue(match) === dateValue;
  });
  return rule?.name ?? null;
}
