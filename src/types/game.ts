// ── BOARD ────────────────────────────────────────────────────────────────────

export interface BoardNode {
  num: number;
  x: number;       // left offset (px from screen left)
  y: number;       // top offset (px from screen top)
  size: number;    // font-size in px
  rotation: number; // degrees (0–359)
  opacity: number; // 0.45–1.0
}

export interface NodeStyle {
  fontFamily: string;
  color: string;
  textShadow: string;
  letterSpacing: string;
  fontWeight: number;
  scaleX: number;
  scaleY: number;
}

// ── GAME STATE ───────────────────────────────────────────────────────────────

export type GamePhase =
  | 'idle'
  | 'countdown'   // 3-2-1 before round
  | 'playing'     // round active
  | 'round_end'   // brief pause showing result
  | 'game_end';   // final result

export interface Player {
  id: string;
  name: string;
  score: number;
  is_ready: boolean;
  is_host: boolean;
}

export interface Round {
  round_number: number;       // 1-based
  target_num: number;
  server_start_time: number;  // unix ms
  winner_id: string | null;
  reaction_ms: number | null;
}

export interface GameState {
  room_id: string;
  room_code: string;
  phase: GamePhase;
  current_round: number;
  total_rounds: number;
  target_num: number | null;
  board: BoardNode[];
  players: Player[];
  rounds: Round[];
  round_duration_ms: number;
}

// ── ROOM ─────────────────────────────────────────────────────────────────────

export interface Room {
  id: string;
  code: string;
  host_id: string;
  guest_id: string | null;
  status: 'waiting' | 'playing' | 'finished';
  total_rounds: number;
  created_at: string;
}

// ── EVENTS (Supabase realtime payloads) ──────────────────────────────────────

export type RealtimeEvent =
  | { type: 'player_joined'; player: Player }
  | { type: 'player_ready'; player_id: string }
  | { type: 'round_start'; round_number: number; target_num: number; server_time: number }
  | { type: 'round_end'; winner_id: string; reaction_ms: number }
  | { type: 'game_end'; winner_id: string }
  | { type: 'player_click'; player_id: string; tapped_num: number; client_time: number };
