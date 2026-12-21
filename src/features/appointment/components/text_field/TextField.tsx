import { useId, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  error?: string;
};

export default function TextField({ label, error, className = '', ...props }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="text-lg font-semibold text-cream">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="mt-3 block min-h-13 w-full rounded-xl border border-line bg-surface px-4 text-[1.0625rem] text-cream transition-colors placeholder:text-muted/60 hover:border-gold/40 focus:border-gold aria-invalid:border-danger"
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
