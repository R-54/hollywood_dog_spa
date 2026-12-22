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

export const LOCALE = 'es-MX';
const longDateFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: true });

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Local calendar date as "YYYY-MM-DD" (`toISOString` would shift it to UTC). */
export const toDateValue = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

const formatTime = (slot: string) => {
  const [hours, minutes] = slot.split(':').map(Number);
  return timeFormat.format(new Date(2000, 0, 1, hours, minutes));
};

/** Minutes since midnight for a "HH:mm" slot. */
const toMinutes = (slot: string) => {
  const [hours, minutes] = slot.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Every calendar day from today through the last day of next month, each with the times
 * still bookable on it. Closed days, and today once its last time has passed, have no slots.
 */
export function getAvailableDays(now: Date) {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  // Day 0 of the month after next is the last day of next month.
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 2, 0);
  const dayCount = lastDay.getDate() + new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;

  return Array.from({ length: dayCount }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const slots = SLOTS_BY_WEEKDAY[date.getDay()].filter((slot) => offset > 0 || toMinutes(slot) > nowMinutes);

    return {
      value: toDateValue(date),
      isToday: offset === 0,
      label: capitalize(longDateFormat.format(date)),
      slots: slots.map((slot) => ({ value: slot, label: formatTime(slot) })),
    };
  });
}

export type AvailableDay = ReturnType<typeof getAvailableDays>[number];
export type TimeSlot = AvailableDay['slots'][number];
