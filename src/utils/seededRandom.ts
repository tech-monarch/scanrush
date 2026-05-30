/**
 * seededRandom.ts
 *
 * A simple, fast seeded PRNG (mulberry32).
 * Same seed = identical sequence on every device.
 * Used to make both players' boards pixel-identical per round.
 */

export function createSeededRandom(seed: number) {
  let s = seed >>> 0; // force uint32

  return function rng(): number {
    s += 0x6d2b79f5;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 0x100000000;
  };
}

export type SeededRandom = ReturnType<typeof createSeededRandom>;
