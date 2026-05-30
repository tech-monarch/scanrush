import type { NodeStyle } from '../types/game';
import { createSeededRandom } from './seededRandom';

export const GAME_FONTS = [
  "'Bebas Neue', sans-serif",
  "'Abril Fatface', serif",
  "'Righteous', sans-serif",
  "'Bungee', sans-serif",
  "'Russo One', sans-serif",
  "'Lilita One', sans-serif",
  "'Audiowide', sans-serif",
  "'Paytone One', sans-serif",
  "'Fredoka One', sans-serif",
  "'Press Start 2P', monospace",
  "'Permanent Marker', cursive",
  "'Boogaloo', sans-serif",
  "'Titan One', sans-serif",
];

const COLOR_GROUPS = [
  ['#6EE7FF', '#5DD4EC', '#7FF0FF', '#4AC5E0'],
  ['#A78BFA', '#9B7BF0', '#C4AAFF', '#8B6FE8'],
  ['#4ADE80', '#3DCC72', '#5EEC94', '#35BB65'],
  ['#FB7185', '#EC6070', '#FF8596', '#E85568'],
  ['#FBB040', '#F5A52E', '#FFC055', '#E8981F'],
  ['#2DD4BF', '#25C2AE', '#3DE8D4', '#1BB5A0'],
  ['#7DD3FC', '#6DC2EC', '#90E0FF', '#60BAE0'],
  ['#FDA4AF', '#F090A0', '#FFB8C0', '#EC7D8E'],
  ['#A3E635', '#94D825', '#B4F542', '#84C820'],
  ['#818CF8', '#7070E8', '#9898FF', '#6060D8'],
];

const GLOW_STYLES = [
  (c: string) => `0 0 20px ${c}60, 0 0 40px ${c}30`,
  (c: string) => `0 0 12px ${c}80`,
  (_: string) => 'none',
  (_: string) => 'none',
  (c: string) => `2px 2px 0px ${c}40`,
  (c: string) => `0 0 30px ${c}50, 0 2px 8px rgba(0,0,0,0.5)`,
];

const LETTER_SPACINGS = ['-0.05em', '0em', '0.02em', '0.05em', '0.1em', '-0.02em'];

/**
 * Generate ALL node styles for a round using a seeded RNG.
 * seed = roundNumber → both players get identical styles.
 *
 * NOTE: call this AFTER generateBoard() — it uses a fresh rng from
 * seed+1000 so the style sequence is separate from the layout sequence
 * but still deterministic.
 */
export function generateStyleMap(
  nums: number[],
  seed: number,
): Record<number, NodeStyle> {
  // Offset seed so style rng doesn't overlap with layout rng
  const rng = createSeededRandom(seed + 1000);
  const map: Record<number, NodeStyle> = {};

  for (const n of nums) {
    const fontFamily    = GAME_FONTS[Math.floor(rng() * GAME_FONTS.length)];
    const colorGroup    = COLOR_GROUPS[Math.floor(rng() * COLOR_GROUPS.length)];
    const color         = colorGroup[Math.floor(rng() * colorGroup.length)];
    const glowFn        = GLOW_STYLES[Math.floor(rng() * GLOW_STYLES.length)];
    const textShadow    = glowFn(color);
    const letterSpacing = LETTER_SPACINGS[Math.floor(rng() * LETTER_SPACINGS.length)];
    const weights       = [400, 500, 700, 800, 900];
    const fontWeight    = weights[Math.floor(rng() * weights.length)];
    const scaleX        = 0.85 + rng() * 0.35;
    const scaleY        = 0.85 + rng() * 0.35;

    map[n] = { fontFamily, color, textShadow, letterSpacing, fontWeight, scaleX, scaleY };
  }

  return map;
}

export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Abril+Fatface&family=Righteous&family=Bungee&family=Russo+One&family=Lilita+One&family=Audiowide&family=Paytone+One&family=Fredoka+One&family=Press+Start+2P&family=Permanent+Marker&family=Boogaloo&family=Titan+One&display=swap';
