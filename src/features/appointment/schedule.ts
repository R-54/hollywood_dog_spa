/** Appointment start times ("HH:mm"), on a 24-hour clock. */
const WEEKDAY_SLOTS = ['09:00', '11:30', '14:00', '16:30'] as const;

/**
 * Start times offered on each weekday (0 = Sunday). Keep in step with `BUSINESS.hours`.
 *
 * TODO: confirm the appointment times with the client.
 */
const SLOTS_BY_WEEKDAY: Record<number, readonly string[]> = {
  0: [],
  1: WEEKDAY_SLOTS,
  2: WEEKDAY_SLOTS,
  3: WEEKDAY_SLOTS,
  4: WEEKDAY_SLOTS,
  5: WEEKDAY_SLOTS,
  6: ['09:00', '11:30'],
};

/** How many open days the picker offers, starting tomorrow. */
const DAYS_SHOWN = 5;

const LOCALE = 'es-MX';
const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' });
const longDateFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: true });

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Local calendar date as "YYYY-MM-DD" (`toISOString` would shift it to UTC). */
const toDateValue = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

const formatTime = (slot: string) => {
  const [hours, minutes] = slot.split(':').map(Number);
  return timeFormat.format(new Date(2000, 0, 1, hours, minutes));
};

/** The next open days after `from`, each with its bookable times. */
export function getAvailableDays(from: Date) {
  const days = [];
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);

  while (days.length < DAYS_SHOWN) {
    const slots = SLOTS_BY_WEEKDAY[date.getDay()];
    if (slots.length > 0) {
      days.push({
        value: toDateValue(date),
        weekday: capitalize(weekdayFormat.format(date).replace('.', '')),
        dayOfMonth: date.getDate(),
        label: capitalize(longDateFormat.format(date)),
        slots: slots.map((slot) => ({ value: slot, label: formatTime(slot) })),
      });
    }
    date.setDate(date.getDate() + 1);
  }

  return days;
}

export type AvailableDay = ReturnType<typeof getAvailableDays>[number];
export type TimeSlot = AvailableDay['slots'][number];
