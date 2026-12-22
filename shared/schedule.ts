import { addDays, daysInMonth, formatDateValue, toUtcDate, weekdayOf, type CalendarDate } from './calendar.ts';
import { getHoliday } from './holidays.ts';

/** The salon's time zone. "Today" and "times already past" are worked out here, wherever the visitor is. */
export const SALON_TIME_ZONE = 'America/Mexico_City';
export const LOCALE = 'es-MX';

/** Start times ("HH:mm", 24-hour clock) every hour from `first` to `last`, both included. Sessions last about an hour. */
const hourlySlots = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => `${String(first + i).padStart(2, '0')}:00`);

const WEEKDAY_SLOTS = hourlySlots(9, 16);
const WEEKEND_SLOTS = hourlySlots(10, 15);

/** Start times offered on each weekday (0 = Sunday). Keep in step with `BUSINESS.hours`. */
const SLOTS_BY_WEEKDAY: Record<number, readonly string[]> = {
  0: WEEKEND_SLOTS,
  1: WEEKDAY_SLOTS,
  2: WEEKDAY_SLOTS,
  3: WEEKDAY_SLOTS,
  4: WEEKDAY_SLOTS,
  5: WEEKDAY_SLOTS,
  6: WEEKEND_SLOTS,
};

// Calendar dates are UTC midnights (see calendar.ts), so they are formatted in UTC.
const longDateFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'UTC' });
const salonClockFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: SALON_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Minutes since midnight for a "HH:mm" slot. */
const toMinutes = (slot: string) => {
  const [hours = 0, minutes = 0] = slot.split(':').map(Number);
  return hours * 60 + minutes;
};

/** "9:00 a.m."-style label for a "HH:mm" slot. */
export const formatTime = (slot: string) => {
  const [hours = 0, minutes = 0] = slot.split(':').map(Number);
  return timeFormat.format(new Date(Date.UTC(2000, 0, 1, hours, minutes)));
};

/** "Lunes, 4 de enero"-style label for a calendar date. */
export const formatDateLabel = (date: CalendarDate) => capitalize(longDateFormat.format(toUtcDate(date)));

/** The calendar date and time of day at the salon at the instant `now`. */
export function getSalonNow(now: Date) {
  const parts = Object.fromEntries(
    salonClockFormat.formatToParts(now).map((part) => [part.type, part.value]),
  ) as Record<Intl.DateTimeFormatPartTypes, string>;
  const date: CalendarDate = { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return { date, value: formatDateValue(date), minutes };
}

/**
 * Every calendar day from today (at the salon) through the last day of next month, each with the
 * times still bookable on it. Closed days, holidays, and today once its last time has passed,
 * have no slots.
 */
export function getAvailableDays(now: Date) {
  const salonNow = getSalonNow(now);
  const today = salonNow.date;
  const nextMonth = today.month === 12 ? { year: today.year + 1, month: 1 } : { year: today.year, month: today.month + 1 };
  const dayCount =
    daysInMonth(today.year, today.month) - today.day + 1 + daysInMonth(nextMonth.year, nextMonth.month);

  return Array.from({ length: dayCount }, (_, offset) => {
    const date = addDays(today, offset);
    const value = formatDateValue(date);
    const holiday = getHoliday(value);
    const slots = holiday
      ? []
      : (SLOTS_BY_WEEKDAY[weekdayOf(date)] ?? []).filter((slot) => offset > 0 || toMinutes(slot) > salonNow.minutes);

    return {
      value,
      isToday: offset === 0,
      label: formatDateLabel(date),
      holiday,
      slots: slots.map((slot) => ({ value: slot, label: formatTime(slot) })),
    };
  });
}

export type AvailableDay = ReturnType<typeof getAvailableDays>[number];
export type TimeSlot = AvailableDay['slots'][number];
