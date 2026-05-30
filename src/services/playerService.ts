/**
 * playerService.ts
 *
 * ScanRush uses anonymous player identities — no auth required.
 * Each browser gets a stable UUID stored in localStorage.
 * Players can set a display name that is also persisted locally.
 */

const PLAYER_ID_KEY   = 'scanrush:player_id';
const PLAYER_NAME_KEY = 'scanrush:player_name';

// ── UUID v4 (crypto API, no library needed) ───────────────────────────────────

function uuidv4(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ── GET OR CREATE PLAYER ID ───────────────────────────────────────────────────

export function getPlayerId(): string {
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

// ── PLAYER NAME ───────────────────────────────────────────────────────────────

const DEFAULT_NAMES = [
  'Falcon', 'Viper', 'Ghost', 'Ace', 'Nova',
  'Blaze', 'Storm', 'Pixel', 'Echo', 'Flux',
];

export function getPlayerName(): string {
  let name = localStorage.getItem(PLAYER_NAME_KEY);
  if (!name) {
    name = DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)];
    localStorage.setItem(PLAYER_NAME_KEY, name);
  }
  return name;
}

export function setPlayerName(name: string): void {
  const trimmed = name.trim().slice(0, 16);
  if (!trimmed) return;
  localStorage.setItem(PLAYER_NAME_KEY, trimmed);
}

// ── PLAYER IDENTITY BUNDLE ────────────────────────────────────────────────────

export interface PlayerIdentity {
  id: string;
  name: string;
}

export function getPlayerIdentity(): PlayerIdentity {
  return {
    id: getPlayerId(),
    name: getPlayerName(),
  };
}
