import type { ReactNode } from 'react';

type Props = {
  icon: 'brush' | 'bath' | 'scissors';
  className?: string;
};

const PATHS: Record<Props['icon'], ReactNode> = {
  brush: (
    <>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M12 13.5V21M10 5.5v5M14 5.5v5M12 5.5v5" />
    </>
  ),
  bath: (
    <>
      <path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" />
      <path d="M6 12V6a2.5 2.5 0 0 1 4.6-1.4M7 19l-1 2M17 19l1 2" />
      <circle cx="14" cy="5" r="1.2" />
      <circle cx="17.5" cy="7.5" r="0.9" />
      <circle cx="14.5" cy="9" r="0.7" />
    </>
  ),
  scissors: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" />
    </>
  ),
};

export default function ServiceIcon({ icon, className }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[icon]}
    </svg>
  );
}
