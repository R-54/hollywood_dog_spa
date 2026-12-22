import sprite from '@/assets/chat/poodle-sprite.webp';
import { FRAME_COUNT } from '@/features/chat/poodleAnimations.ts';

type Props = {
  /** Index of the frame to show, from `POSE`. */
  frame: number;
  /** Size and position. The box keeps the frame's aspect ratio. */
  className?: string;
};

/**
 * One frame of the poodle sprite. The whole strip is a single image that slides inside a
 * clipping box, so changing frames costs no request and no repaint of the image. Decorative.
 */
export default function PoodleSprite({ frame, className = '' }: Props) {
  return (
    <div className={`aspect-[250/240] overflow-hidden ${className}`} aria-hidden="true">
      <img
        src={sprite.src}
        alt=""
        draggable={false}
        decoding="async"
        width={250 * FRAME_COUNT}
        height={240}
        className="block h-full w-[1200%] max-w-none select-none"
        style={{ transform: `translateX(${(-100 * frame) / FRAME_COUNT}%)` }}
      />
    </div>
  );
}
