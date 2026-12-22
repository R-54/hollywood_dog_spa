import { useEffect, useState } from 'react';
import { POODLE_ANIMATIONS, type PoodleAnimation } from '@/features/chat/poodleAnimations.ts';
import { usePrefersReducedMotion } from './usePrefersReducedMotion.ts';

type State = {
  /** The animation played over the base one, or null to show the base. */
  oneShot: { name: PoodleAnimation; key: number } | null;
  plays: number;
  /** Position in the running animation; ignored when `id` names another one. */
  cursor: { id: string; step: number };
};

/**
 * Drives the poodle avatar. `base` loops; `play(name)` plays an animation once over it and
 * then returns to the base. `intro` is played once on mount. With reduced motion, each
 * animation shows only its still pose.
 */
export function usePoodleAnimation(base: PoodleAnimation, intro?: PoodleAnimation) {
  const reducedMotion = usePrefersReducedMotion();
  const [state, setState] = useState<State>(() => ({
    oneShot: intro ? { name: intro, key: 0 } : null,
    plays: 0,
    cursor: { id: '', step: 0 },
  }));

  const { oneShot } = state;
  const name = oneShot?.name ?? base;
  const loops = oneShot === null;
  const animation = POODLE_ANIMATIONS[name];
  const steps = reducedMotion
    ? [[animation.still, animation.steps.reduce((total, [, ms]) => total + ms, 0)] as const]
    : animation.steps;
  const id = `${name}:${oneShot?.key ?? 'base'}:${reducedMotion}`;
  const step = state.cursor.id === id ? state.cursor.step : 0;
  const [frame, ms] = steps[step];
  const isLastStep = step === steps.length - 1;
  const isStill = loops && steps.length === 1;

  useEffect(() => {
    if (isStill) return;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!isLastStep) return { ...prev, cursor: { id, step: step + 1 } };
        if (loops) return { ...prev, cursor: { id, step: 0 } };
        return { ...prev, oneShot: null };
      });
    }, ms);
    return () => window.clearTimeout(timer);
  }, [id, step, ms, isLastStep, loops, isStill]);

  const play = (next: PoodleAnimation) =>
    setState((prev) => ({ ...prev, oneShot: { name: next, key: prev.plays + 1 }, plays: prev.plays + 1 }));

  return { frame, play };
}
