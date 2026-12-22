import type { AvailableDay } from '../../schedule.ts';

type Props = {
  days: readonly AvailableDay[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export default function DayPicker({ days, value, onChange, error }: Props) {
  return (
    <fieldset aria-describedby={error ? 'appointment-day-error' : undefined}>
      <legend className="text-lg font-semibold text-ink">1. Selecciona el día</legend>

      <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3">
        {days.map((day) => (
          <label
            key={day.value}
            className="flex min-h-18 cursor-pointer flex-col items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-gold/60 has-checked:border-gold-deep has-checked:bg-gold-deep has-checked:text-on-gold has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-gold-deep"
          >
            <input
              type="radio"
              name="day"
              value={day.value}
              checked={value === day.value}
              onChange={() => onChange(day.value)}
              aria-label={day.label}
              className="sr-only"
            />
            <span aria-hidden="true" className="text-[0.9375rem]">
              {day.weekday}
            </span>
            <span aria-hidden="true" className="text-2xl leading-tight font-semibold">
              {day.dayOfMonth}
            </span>
          </label>
        ))}
      </div>

      {error && (
        <p id="appointment-day-error" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
