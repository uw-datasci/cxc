/**
 * Pure motion helpers for the projects coverflow. The track has one continuous position,
 * `pos`, in card units: the card whose index equals `pos` sits dead centre, and every other
 * card's look is interpolated from how far it is from that point.
 */

export interface CardLook {
  /** Horizontal shift from the centre, as a percentage of the card's own width. */
  x: number;
  scale: number;
  opacity: number;
  z: number;
}

/**
 * Keyframes at whole offsets from the centre, mirrored for the left side. Opacity reaches 0
 * at the far edge (±2.5 with five cards), so a card that wraps from one end of the track to
 * the other does so while invisible.
 */
const KEYFRAMES: readonly [offset: number, x: number, scale: number, opacity: number][] = [
  [0, 0, 1, 1],
  [1, 56, 0.7, 0.6],
  [2, 92, 0.5, 0.35],
  [2.5, 110, 0.4, 0],
];

/** `a mod n`, always in `[0, n)`. */
export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Signed distance of card `index` from the centre at position `pos`, wrapped into `[-n/2, n/2)`. */
export const wrapOffset = (index: number, pos: number, n: number) =>
  mod(index - pos + n / 2, n) - n / 2;

/** The card nearest the centre at position `pos`. */
export const focusedIndex = (pos: number, n: number) => mod(Math.round(pos), n);

/** Shortest signed number of steps from `from` to `to` around a ring of `n`. */
export const shortestSteps = (from: number, to: number, n: number) =>
  mod(to - from + Math.floor(n / 2), n) - Math.floor(n / 2);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How a card at `offset` from the centre looks, interpolated between the keyframes. */
export function lookAt(offset: number): CardLook {
  const side = Math.sign(offset) || 1;
  const d = Math.min(Math.abs(offset), KEYFRAMES[KEYFRAMES.length - 1][0]);

  let i = 0;
  while (i < KEYFRAMES.length - 2 && d > KEYFRAMES[i + 1][0]) i += 1;
  const [o0, x0, s0, a0] = KEYFRAMES[i];
  const [o1, x1, s1, a1] = KEYFRAMES[i + 1];
  const t = (d - o0) / (o1 - o0);

  return {
    x: side * lerp(x0, x1, t),
    scale: lerp(s0, s1, t),
    opacity: lerp(a0, a1, t),
    // Nearer cards stack on top.
    z: Math.round(40 - d * 10),
  };
}

export const transformOf = (look: CardLook) =>
  `translate(-50%, -50%) translateX(${look.x.toFixed(3)}%) scale(${look.scale.toFixed(4)})`;

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Ease-in for ramping the drift back up after a pause. */
export const easeInQuad = (t: number) => t * t;
