import lockupDark from '../../../../assets/logo-lockup-dark.webp';
import lockupDarkSmall from '../../../../assets/logo-lockup-dark-sm.webp';
import lockupLight from '../../../../assets/logo-lockup-light.webp';
import lockupLightSmall from '../../../../assets/logo-lockup-light-sm.webp';
import type { Theme } from '../../../../stores/theme/themeContext.ts';
import { useTheme } from '../../../../stores/theme/useTheme.ts';

/** Each theme's version of the client's lockup: gold on transparent, the light one drawn for light backgrounds. */
const SOURCES: Record<Theme, { small: string; large: string }> = {
  light: { small: lockupLightSmall, large: lockupLight },
  dark: { small: lockupDarkSmall, large: lockupDark },
};

// Pixel sizes of the files. Both themes share them, so switching theme doesn't move the layout.
const WIDTH = 1164;
const HEIGHT = 697;

type Props = {
  alt: string;
  className?: string;
};

/**
 * The full brand lockup (emblem, monogram, name and tagline) for the welcome section.
 * It is the page's largest element above the fold, so it loads with high priority and never lazily.
 */
export default function BrandLockup({ alt, className = '' }: Props) {
  const { theme } = useTheme();
  const { small, large } = SOURCES[theme];

  return (
    <img
      src={large}
      srcSet={`${small} ${WIDTH / 2}w, ${large} ${WIDTH}w`}
      // Matches the layout in Welcome.tsx: the left column on large screens, at most 35rem on tablets,
      // and 1.5 times the welcome photo's width (--welcome-media-w) on phones, at most 30rem.
      sizes="(min-width: 1024px) 500px, (min-width: 640px) 560px, 480px"
      width={WIDTH}
      height={HEIGHT}
      alt={alt}
      fetchPriority="high"
      className={`block h-auto w-full ${className}`}
    />
  );
}
