import { useEffect, useState } from 'react';

/** When the hello appears after the page loads, and how long it stays. */
const NUDGE_DELAY_MS = 6000;
const NUDGE_DURATION_MS = 6000;

/**
 * Whether the chat launcher is saying hello: once, a few seconds after the page loads. Never
 * shows, or stops early, once `enabled` turns false (the visitor opened the chat).
 */
export function useLauncherNudge(enabled: boolean) {
  const [isNudging, setIsNudging] = useState(false);

  useEffect(() => {
    const start = window.setTimeout(() => setIsNudging(true), NUDGE_DELAY_MS);
    const stop = window.setTimeout(() => setIsNudging(false), NUDGE_DELAY_MS + NUDGE_DURATION_MS);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
    };
  }, []);

  return enabled && isNudging;
}
