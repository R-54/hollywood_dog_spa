import emblem from '@/assets/logo-emblem.png';

type Props = {
  size?: number;
  className?: string;
};

/**
 * The brand's circular poodle emblem. Decorative: pair it with visible brand text.
 * Gold on a transparent background, so it sits on any light surface.
 */
export default function Logo({ size = 40, className = '' }: Props) {
  return (
    <img
      src={emblem.src}
      alt=""
      width={size}
      height={size}
      decoding="async"
      className={`rounded-full ${className}`}
    />
  );
}
