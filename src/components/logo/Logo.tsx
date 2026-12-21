import emblem from '../../assets/logo-emblem.png';

type Props = {
  size?: number;
  className?: string;
};

/**
 * The brand's circular poodle emblem. Decorative: pair it with visible brand text.
 * The image has a black background, so `mix-blend-lighten` blends it into any dark surface.
 */
export default function Logo({ size = 40, className = '' }: Props) {
  return (
    <img
      src={emblem}
      alt=""
      width={size}
      height={size}
      decoding="async"
      className={`rounded-full mix-blend-lighten ${className}`}
    />
  );
}
