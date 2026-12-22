import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useCarousel } from '../../hooks/useCarousel.ts';
import type { RecentDog } from '../../recentDogs.ts';

type Props = {
  dogs: readonly RecentDog[];
};

/** Horizontal swipe distance, in px, that changes the slide. */
const SWIPE_THRESHOLD = 40;

const ARROW_BUTTON =
  'pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-surface/90 text-gold-deep shadow-card backdrop-blur-sm transition hover:border-gold hover:bg-surface';

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={direction === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  );
}

/**
 * Photos of recently groomed dogs. The active photo sits in the middle with its
 * neighbours peeking out on each side. Visitors change it with the arrows, the dots,
 * a swipe or the keyboard's arrow keys.
 */
export default function DogCarousel({ dogs }: Props) {
  const { index, offsetOf, goTo, next, prev } = useCarousel(dogs.length);
  const swipeStartX = useRef<number | null>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') prev();
    if (event.key === 'ArrowRight') next();
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') swipeStartX.current = event.clientX;
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (swipeStartX.current === null) return;
    const distance = event.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (distance <= -SWIPE_THRESHOLD) next();
    if (distance >= SWIPE_THRESHOLD) prev();
  };

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Perritos consentidos recientemente"
      // On phones the slide width also follows the screen height, so the buttons under the carousel stay in view.
      className="w-full [--slide-w:min(64vw,20rem,22svh)] sm:[--slide-w:20rem] lg:[--slide-w:21rem]"
      onKeyDown={handleKeyDown}
    >
      <div className="relative">
        {/* Slides. The edges fade out so the peeking neighbours read as "more to see". */}
        <div
          aria-live="polite"
          className="relative h-[calc(var(--slide-w)*1.25)] touch-pan-y overflow-hidden mask-x-from-92% mask-x-to-100%"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => (swipeStartX.current = null)}
        >
          {dogs.map((dog, i) => {
            const offset = offsetOf(i);
            const active = offset === 0;
            const visible = Math.abs(offset) <= 1;

            return (
              <div
                key={dog.id}
                role="group"
                aria-roledescription="foto"
                aria-label={`${i + 1} de ${dogs.length}`}
                aria-hidden={!active}
                inert={!active}
                className="absolute top-0 left-1/2 aspect-4/5 w-(--slide-w) overflow-hidden rounded-3xl border border-line bg-gold-soft shadow-card transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  transform: `translateX(calc(-50% + ${offset} * (100% + 1rem))) scale(${active ? 1 : 0.86})`,
                  opacity: visible ? (active ? 1 : 0.8) : 0,
                  zIndex: active ? 2 : 1,
                }}
              >
                <img
                  src={dog.image}
                  alt={dog.alt}
                  width={800}
                  height={1000}
                  loading={visible ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  draggable={false}
                  className="size-full object-cover select-none"
                />
              </div>
            );
          })}
        </div>

        {/* Arrows sit on the edges of the active photo. */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 flex w-[calc(var(--slide-w)+2.75rem)] -translate-x-1/2 items-center justify-between">
          <button type="button" className={ARROW_BUTTON} onClick={prev} aria-label="Foto anterior">
            <Chevron direction="left" />
          </button>
          <button type="button" className={ARROW_BUTTON} onClick={next} aria-label="Foto siguiente">
            <Chevron direction="right" />
          </button>
        </div>
      </div>

      <div className="mt-5 flex justify-center gap-2">
        {dogs.map((dog, i) => (
          <button
            key={dog.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ver foto ${i + 1}`}
            aria-current={i === index}
            className="group grid h-6 cursor-pointer place-items-center px-0.5"
          >
            <span className="block h-2 w-2 rounded-full bg-line transition-all duration-300 group-hover:bg-gold/60 group-aria-current:w-7 group-aria-current:bg-gold" />
          </button>
        ))}
      </div>
    </section>
  );
}
