/**
 * Poses and animations of the chat's poodle avatar.
 *
 * The poses are the frames of `assets/chat/poodle-sprite.webp`: one horizontal strip of
 * transparent 250 × 240 frames, all drawn peeking over the same ledge, so the dog stays in
 * place from frame to frame.
 */
export const POSE = {
  idle: 0,
  bark: 1, // mouth wide open, cheeks bouncing
  earFlap: 2, // mouth open, ears flapping
  // 3 is a near copy of idle and isn't used.
  happy: 4, // eyes closed, smiling
  tongue: 5,
  tongueTilt: 6, // tongue out, head tilted, ears moving
  happyTongue: 7, // eyes closed, tongue out
  tilt: 8, // curious head tilt
  wave: 9, // wink and a raised paw
  surprised: 10,
  yawn: 11,
} as const;

export const FRAME_COUNT = 12;
// The ledge, the flat bottom of the dog's body, is 87.9% down the frame; the paws hang below it.

type Pose = (typeof POSE)[keyof typeof POSE];
type Step = readonly [pose: Pose, ms: number];
type Animation = {
  steps: readonly Step[];
  /** The one pose shown instead when the visitor prefers reduced motion. */
  still: Pose;
};

const { idle, bark, earFlap, happy, tongue, tongueTilt, happyTongue, tilt, wave, surprised, yawn } = POSE;

/**
 * An animation loops when it is the avatar's base animation and plays once when it is
 * played over it (see `usePoodleAnimation`).
 */
export const POODLE_ANIMATIONS = {
  /** Launcher at rest: changes rarely, so it doesn't pull attention from the page. */
  calm: { steps: [[idle, 7000], [tongue, 1400], [idle, 6500], [tilt, 1300]], still: idle },
  /** Chat open and quiet. Yawns once the visitor has been idle for about 20 s. */
  idle: {
    steps: [
      [idle, 4000], [tilt, 1300], [idle, 3500], [tongue, 1600], [idle, 4000],
      [happyTongue, 900], [idle, 4500], [yawn, 1700], [happy, 600],
    ],
    still: idle,
  },
  /** The visitor is typing: eager to hear it. */
  listening: { steps: [[tongue, 2200], [tongueTilt, 700]], still: tongue },
  /** Waiting for the assistant's reply. */
  thinking: { steps: [[tilt, 1100], [tongueTilt, 450]], still: tilt },
  /** Chat opened. */
  greet: {
    steps: [
      [surprised, 260], [bark, 160], [earFlap, 160], [bark, 160], [earFlap, 160],
      [wave, 1500], [happy, 500],
    ],
    still: wave,
  },
  /** The visitor sent a message. */
  heard: { steps: [[earFlap, 170], [bark, 170], [earFlap, 170]], still: earFlap },
  /** A reply arrived. */
  delighted: { steps: [[bark, 150], [earFlap, 150], [bark, 150], [happy, 1100]], still: happy },
  /** Pointer over the launcher. */
  lick: { steps: [[tongue, 600], [happyTongue, 700]], still: tongue },
  /** Saying hello or goodbye. */
  wave: { steps: [[wave, 1600]], still: wave },
} as const satisfies Record<string, Animation>;

export type PoodleAnimation = keyof typeof POODLE_ANIMATIONS;
