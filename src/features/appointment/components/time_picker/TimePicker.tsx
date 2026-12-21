import type { TimeSlot } from '../../schedule.ts';

type Props = {
  /** Times for the chosen day, or `undefined` while no day is chosen. */
  slots: readonly TimeSlot[] | undefined;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export default function TimePicker({ slots, value, onChange, error }: Props) {
  return (
    <fieldset aria-describedby={error ? 'appointment-time-error' : undefined}>
      <legend className="text-lg font-semibold text-cream">2. Selecciona la hora</legend>

      {slots ? (
        <div className="mt-3 flex flex-wrap gap-2 sm:gap-3">
          {slots.map((slot) => (
            <label
              key={slot.value}
              className="flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-[0.9375rem] whitespace-nowrap text-cream transition-colors hover:border-gold/60 has-checked:border-gold has-checked:bg-gold has-checked:font-semibold has-checked:text-[#17130a] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-gold-light"
            >
              <input
                type="radio"
                name="time"
                value={slot.value}
                checked={value === slot.value}
                onChange={() => onChange(slot.value)}
                className="sr-only"
              />
              {slot.label}
            </label>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-[0.9375rem] text-muted">Elige un día para ver los horarios disponibles.</p>
      )}

      {error && (
        <p id="appointment-time-error" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
