import type { BoardNode } from '../types/game';
import { createSeededRandom } from './seededRandom';

interface GenerateOptions {
  count?: number;
  seed: number;
  screenW?: number;
  screenH?: number;
  // Safe zones so numbers never spawn behind HUD overlays
  topSafe?: number;     // px reserved at top (default 110 for ScoreBoard)
  bottomSafe?: number;  // px reserved at bottom (default 160 for TargetDisplay)
}

const NODE_MIN_SIZE = 28;
const NODE_MAX_SIZE = 58;
const EDGE_BLEED = 16;

export function generateBoard({
  count = 50,
  seed,
  screenW = window.innerWidth,
  screenH = window.innerHeight,
  topSafe = 110,
  bottomSafe = 160,
}: GenerateOptions): BoardNode[] {
  const rng = createSeededRandom(seed);

  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  const placed: BoardNode[] = [];

  // Usable vertical range — between the two HUD overlays
  const yMin = topSafe + EDGE_BLEED;
  const yMax = screenH - bottomSafe - EDGE_BLEED;

  for (const num of numbers) {
    const size = NODE_MIN_SIZE + Math.floor(rng() * (NODE_MAX_SIZE - NODE_MIN_SIZE));
    const rotation = getSeededRotation(rng);
    const opacity = 0.45 + rng() * 0.55;

    let x = EDGE_BLEED;
    let y = yMin;

    for (let attempt = 0; attempt < 60; attempt++) {
      const tx = EDGE_BLEED + rng() * (screenW - size - EDGE_BLEED * 2);
      const ty = yMin + rng() * Math.max(0, yMax - yMin - size);

      const tooClose = placed.some((p) => {
        const dx = Math.abs(p.x - tx);
        const dy = Math.abs(p.y - ty);
        const minDist = (p.size + size) * 0.48;
        return dx < minDist && dy < minDist;
      });

      if (!tooClose) {
        x = tx;
        y = ty;
        break;
      }

      // last attempt — just use whatever position
      if (attempt === 59) { x = tx; y = ty; }
    }

    placed.push({ num, x, y, size, rotation, opacity });
  }

  return placed;
}

function getSeededRotation(rng: () => number): number {
  const r = rng();
  if (r < 0.45)  return (rng() - 0.5) * 50;          // near-normal
  if (r < 0.65)  return 155 + rng() * 50;             // upside down
  if (r < 0.80)  return 60  + rng() * 60;             // sideways right
  if (r < 0.92)  return 240 + rng() * 60;             // sideways left
  return rng() * 360;                                  // fully wild
}