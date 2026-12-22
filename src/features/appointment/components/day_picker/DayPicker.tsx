import { useState } from 'react';
import ArrowIcon from '@/components/arrow_icon/ArrowIcon.tsx';
import { toDateValue } from '@/domain/calendar.ts';
import { capitalize, LOCALE, type AvailableDay } from '@/domain/schedule.ts';

type Props = {
  /** Every day in the booking window, in order. Days without slots are shown but can't be chosen; holidays are listed under the calendar. */
  days: readonly AvailableDay[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

const monthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'narrow' });
const weekdayLongFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' });

/** Weeks start on Monday. 2024-01-01 was a Monday, so it anchors the column headers. */
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => {
  const date = new Date(2024, 0, 1 + i);
  return { short: weekdayFormat.format(date).toUpperCase(), long: weekdayLongFormat.format(date) };
});

/** "YYYY-MM" of a "YYYY-MM-DD" day value. */
const toMonthKey = (dayValue: string) => dayValue.slice(0, 7);

/** The month's dates, preceded by `null` padding so the 1st falls under its weekday column. */
function getMonthCells(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const padding = (first.getDay() + 6) % 7;

  return [
    ...Array.from({ length: padding }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month - 1, i + 1)),
  ];
}

const navButtonClasses =
  'flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold/60 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-deep disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line';

export default function DayPicker({ days, value, onChange, error }: Props) {
  const months = [...new Set(days.map((day) => toMonthKey(day.value)))];
  const daysByValue = new Map(days.map((day) => [day.value, day]));
  // Open on the chosen day's month, or else the first month with a day that can be booked.
  const [monthIndex, setMonthIndex] = useState(() => {
    const initialDay = value || days.find((day) => day.slots.length > 0)?.value || '';
    return Math.max(0, months.indexOf(toMonthKey(initialDay)));
  });

  const monthKey = months[monthIndex];
  const [year, month] = monthKey.split('-').map(Number);
  const monthLabel = capitalize(monthFormat.format(new Date(year, month - 1, 1)));
  const monthHolidays = days.filter((day) => day.holiday && toMonthKey(day.value) === monthKey);

  return (
    <fieldset aria-describedby={error ? 'appointment-day-error' : undefined}>
      <legend className="text-lg font-semibold text-ink">1. Selecciona el día</legend>

      <div className="mt-3 max-w-md">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMonthIndex(monthIndex - 1)}
            disabled={monthIndex === 0}
            aria-label="Mes anterior"
            className={navButtonClasses}
          >
            <span className="rotate-180">
              <ArrowIcon />
            </span>
          </button>
          <p aria-live="polite" className="text-[1.0625rem] font-semibold text-ink">
            {monthLabel}
          </p>
          <button
            type="button"
            onClick={() => setMonthIndex(monthIndex + 1)}
            disabled={monthIndex === months.length - 1}
            aria-label="Mes siguiente"
            className={navButtonClasses}
          >
            <ArrowIcon />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-2">
          {WEEKDAYS.map((weekday) => (
            <abbr
              key={weekday.long}
              title={weekday.long}
              className="pb-1 text-center text-sm text-muted no-underline"
            >
              {weekday.short}
            </abbr>
          ))}

          {getMonthCells(monthKey).map((date, index) => {
            if (!date) return <span key={`pad-${index}`} aria-hidden="true" />;

            const dayValue = toDateValue(date);
            const day = daysByValue.get(dayValue);
            const isOpen = day !== undefined && day.slots.length > 0;

            if (!isOpen) {
              return (
                <span
                  key={dayValue}
                  aria-hidden="true"
                  title={day?.holiday ? `Cerrado: ${day.holiday}` : undefined}
                  className={`flex aspect-square items-center justify-center rounded-lg text-[0.9375rem] text-muted/50 ${day ? 'line-through' : ''}`}
                >
                  {date.getDate()}
                </span>
              );
            }

            return (
              <label
                key={dayValue}
                className="relative flex aspect-square cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-[0.9375rem] font-semibold text-ink transition-colors hover:border-gold/60 has-checked:border-gold-deep has-checked:bg-gold-deep has-checked:text-on-gold has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-gold-deep"
              >
                <input
                  type="radio"
                  name="day"
                  value={dayValue}
                  checked={value === dayValue}
                  onChange={() => onChange(dayValue)}
                  aria-label={day.isToday ? `Hoy, ${day.label}` : day.label}
                  className="sr-only"
                />
                <span aria-hidden="true">{date.getDate()}</span>
                {day.isToday && (
                  <span aria-hidden="true" className="absolute bottom-1.5 size-1 rounded-full bg-current" />
                )}
              </label>
            );
          })}
        </div>
        {monthHolidays.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1 text-sm text-muted">
            {monthHolidays.map((day) => (
              <li key={day.value}>
                Cerrado el {day.label.toLowerCase()}: {day.holiday}
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p id="appointment-day-error" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
