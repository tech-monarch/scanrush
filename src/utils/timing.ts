/**
 * timing.ts
 * 
 * All reaction timing is server-authoritative.
 * Frontend only DISPLAYS — Supabase timestamps are the source of truth.
 * 
 * Flow:
 *   1. Server broadcasts round_start with server_timestamp
 *   2. Player taps a number → POST click event with client timestamp
 *   3. Server receives click, records its own server_received_at
 *   4. Reaction time = server_received_at - round_start_server_time
 *   5. Winner = lowest server-computed reaction time
 *
 * This prevents:
 *   - Clock skew cheating
 *   - Network lag exploitation
 *   - Frontend timer manipulation
 */

export interface RoundTimingResult {
  reaction_ms: number;   // milliseconds from round start to server receipt
  winner_id: string;
  loser_id: string;
}

export interface ClientClickPayload {
  room_id: string;
  round_id: string;
  player_id: string;
  target_num: number;
  tapped_num: number;
  client_timestamp: number;   // Date.now() — informational only, not used for scoring
}

// ── LOCAL DISPLAY TIMER (visual only, not used for scoring) ──────────────────

export interface DisplayTimer {
  start: () => void;
  stop: () => void;
  getElapsed: () => number;   // ms since start
  reset: () => void;
}

export function createDisplayTimer(): DisplayTimer {
  let startTime: number | null = null;
  let stopped = false;
  let stoppedAt: number | null = null;

  return {
    start() {
      startTime = Date.now();
      stopped = false;
      stoppedAt = null;
    },
    stop() {
      if (!stopped && startTime !== null) {
        stoppedAt = Date.now();
        stopped = true;
      }
    },
    getElapsed() {
      if (startTime === null) return 0;
      return (stopped ? stoppedAt! : Date.now()) - startTime;
    },
    reset() {
      startTime = null;
      stopped = false;
      stoppedAt = null;
    },
  };
}

// ── ROUND COUNTDOWN (visual only) ───────────────────────────────────────────

export interface RoundCountdown {
  remaining: number;   // 0–1, fraction of time remaining
  ms_left: number;
}

export function calcRoundCountdown(
  roundStartServerMs: number,
  roundDurationMs: number,
  serverNowMs: number,
): RoundCountdown {
  const elapsed = serverNowMs - roundStartServerMs;
  const ms_left = Math.max(0, roundDurationMs - elapsed);
  const remaining = ms_left / roundDurationMs;
  return { remaining, ms_left };
}

// ── SERVER CLOCK OFFSET ESTIMATION ──────────────────────────────────────────
// Supabase gives us server timestamps; we estimate offset for display accuracy

let _serverOffsetMs = 0;

export function setServerClockOffset(
  clientSentAt: number,
  serverReceivedAt: number,
  clientReceivedAt: number,
): void {
  // Simple NTP-like estimate: ignore half round-trip
  const rtt = clientReceivedAt - clientSentAt;
  const estimated = serverReceivedAt + rtt / 2;
  _serverOffsetMs = estimated - clientReceivedAt;
}

export function serverNow(): number {
  return Date.now() + _serverOffsetMs;
}

// ── DISPLAY HELPERS ──────────────────────────────────────────────────────────

export function formatReactionTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatCountdown(ms: number): string {
  return (ms / 1000).toFixed(1);
}
