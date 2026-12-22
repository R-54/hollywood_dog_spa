import { useSyncExternalStore } from 'react';

type Keyboard = {
  /** Whether an on-screen keyboard is covering part of the page. */
  isOpen: boolean;
  /** The part of the page still visible, in CSS pixels from the top of the layout viewport. */
  top: number;
  height: number;
};

/** A smaller gap is the browser's toolbar changing size, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 120;
const CLOSED: Keyboard = { isOpen: false, top: 0, height: 0 };

let snapshot = CLOSED;

function read(): Keyboard {
  const viewport = window.visualViewport;
  if (!viewport) return CLOSED;
  // A keyboard shrinks the visual viewport without zooming; pinch zoom shrinks it by zooming.
  const covered = document.documentElement.clientHeight - viewport.height;
  const isOpen = viewport.scale < 1.05 && covered > MIN_KEYBOARD_HEIGHT;
  const top = Math.round(viewport.offsetTop);
  const height = Math.round(viewport.height);
  if (isOpen !== snapshot.isOpen || top !== snapshot.top || height !== snapshot.height) {
    snapshot = isOpen ? { isOpen, top, height } : CLOSED;
  }
  return snapshot;
}

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  viewport?.addEventListener('resize', onChange);
  viewport?.addEventListener('scroll', onChange);
  return () => {
    viewport?.removeEventListener('resize', onChange);
    viewport?.removeEventListener('scroll', onChange);
  };
}

/**
 * The on-screen keyboard of phones and tablets, and the part of the page it leaves visible.
 * iOS draws the keyboard over the page instead of resizing it, so anything fixed to the bottom
 * of the screen ends up behind it unless it is moved into this visible part.
 */
export function useOnScreenKeyboard() {
  return useSyncExternalStore(subscribe, read, () => CLOSED);
}
