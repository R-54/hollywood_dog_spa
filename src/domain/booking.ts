import { parseDateValue } from './calendar.ts';
import { getAvailableDays } from './schedule.ts';

/** A date or time that can't be booked. Its message is in Spanish, for the visitor or the assistant. */
export class BookingSlotError extends Error {
  override name = 'BookingSlotError';
}

/**
 * The bookable day and slot for a date ("YYYY-MM-DD") and a start time ("HH:mm") at `now`. Throws a
 * `BookingSlotError` saying what is wrong: a past or far-off date, a holiday, a closed day, a time
 * that isn't one of the day's slots.
 */
export function findBookableSlot(date: string, time: string, now: Date) {
  if (!parseDateValue(date)) throw new BookingSlotError(`La fecha ${date} no existe.`);

  const calendar = getAvailableDays(now);
  const day = calendar.find((candidate) => candidate.value === date);
  if (!day) {
    const today = calendar[0];
    throw new BookingSlotError(
      today && date < today.value
        ? 'Esa fecha ya pasó.'
        : `Solo se pueden agendar citas hasta el ${calendar.at(-1)?.label ?? 'próximo mes'}.`,
    );
  }
  if (day.holiday) throw new BookingSlotError(`El salón está cerrado el ${day.label} por ${day.holiday}.`);
  if (day.slots.length === 0) {
    throw new BookingSlotError(
      day.isToday ? 'Ya no quedan horarios para hoy.' : `El salón está cerrado el ${day.label}.`,
    );
  }

  const slot = day.slots.find((candidate) => candidate.value === time);
  if (!slot) {
    const open = day.slots.map((candidate) => candidate.value).join(', ');
    throw new BookingSlotError(`Las ${time} no es un horario disponible el ${day.label}. Horarios disponibles: ${open}.`);
  }
  return { day, slot };
}
