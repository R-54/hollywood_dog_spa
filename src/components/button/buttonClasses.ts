export type ButtonVariant = 'primary' | 'outline';
export type ButtonSize = 'md' | 'sm';

const BASE =
  'inline-flex items-center justify-center gap-2.5 rounded-lg border-[1.5px] font-semibold tracking-wide transition duration-200 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-gold-gradient text-[#17130a] shadow-[0_6px_24px_-8px_rgb(217_180_67/0.55)] hover:-translate-y-px hover:shadow-[0_10px_32px_-8px_rgb(217_180_67/0.7)]',
  outline: 'border-gold bg-transparent text-gold-light hover:bg-gold/10',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-13 px-7 text-[1.0625rem]',
  sm: 'min-h-10 px-[18px] text-[0.9375rem]',
};

/** Class string shared by `Button` and `ButtonLink`, so both look the same. */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className = '') {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}
