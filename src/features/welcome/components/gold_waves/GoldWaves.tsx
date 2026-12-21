import { useId } from 'react';

type Props = {
  className?: string;
};

const LINE_COUNT = 22;

// Two bands of fine, slightly diverging curves, echoing flowing gold silk.
const TOP_BAND = Array.from({ length: LINE_COUNT }, (_, i) => {
  const o = i * 7;
  return `M-80 ${340 + o} C 320 ${140 + o * 1.5}, 760 ${420 - o * 0.6}, 1520 ${-60 + o * 0.9}`;
});

const BOTTOM_BAND = Array.from({ length: LINE_COUNT }, (_, i) => {
  const o = i * 7;
  return `M-80 ${980 - o * 0.4} C 420 ${760 + o * 0.8}, 900 ${980 - o * 1.4}, 1520 ${560 + o}`;
});

const SPARKS = [
  [180, 260, 1.6],
  [1120, 180, 1.2],
  [1300, 420, 1.8],
  [260, 720, 1.2],
  [980, 820, 1.5],
  [640, 120, 1],
  [80, 520, 1],
  [1380, 760, 1.2],
] as const;

export default function GoldWaves({ className }: Props) {
  const id = useId();
  const strokeId = `${id}-stroke`;
  const glowId = `${id}-glow`;

  return (
    <svg
      className={className}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={strokeId} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d9b443" stopOpacity="0" />
          <stop offset="0.35" stopColor="#f4d987" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#d9b443" stopOpacity="0.45" />
          <stop offset="1" stopColor="#a37c25" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="#f4d987" stopOpacity="1" />
          <stop offset="1" stopColor="#f4d987" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="origin-center animate-wave-drift motion-reduce:animate-none" stroke={`url(#${strokeId})`} strokeWidth="0.8">
        {TOP_BAND.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g
        className="origin-center animate-wave-drift [animation-direction:alternate-reverse] [animation-duration:18s] motion-reduce:animate-none"
        stroke={`url(#${strokeId})`} strokeWidth="0.8">
        {BOTTOM_BAND.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      <g fill={`url(#${glowId})`}>
        {SPARKS.map(([cx, cy, r], i) => (
          <circle
            key={`${cx}-${cy}`}
            className="animate-twinkle motion-reduce:animate-none"
            style={{ animationDelay: `${(i % 3) * 1.3}s` }}
            cx={cx}
            cy={cy}
            r={r * 3}
          />
        ))}
      </g>
    </svg>
  );
}
