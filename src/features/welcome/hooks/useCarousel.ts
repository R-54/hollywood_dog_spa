import { useState } from 'react';

/** State for a carousel of `count` slides that wraps around at both ends. */
export function useCarousel(count: number) {
  const [index, setIndex] = useState(0);

  const goTo = (target: number) => setIndex(((target % count) + count) % count);
  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1);

  /** Signed distance of slide `i` from the active one, wrapping around (e.g. -1, 0, 1). */
  const offsetOf = (i: number) => {
    let offset = (i - index) % count;
    if (offset > count / 2) offset -= count;
    if (offset < -count / 2) offset += count;
    return offset;
  };

  return { index, offsetOf, goTo, next, prev };
}
