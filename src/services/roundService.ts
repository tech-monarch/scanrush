import { supabase } from './supabaseClient';
import type { RoundRow, ClickRow } from '../types/database';

// ── CREATE ROUND ─────────────────────────────────────────────────────────────
// Called by host only. Server timestamp is set here — this IS the timing source.

export async function createRound(
  roomId: string,
  roundNumber: number,
  targetNum: number,
): Promise<RoundRow> {
  const { data, error } = await supabase
    .from('rounds')
    .insert({
      room_id: roomId,
      round_number: roundNumber,
      target_num: targetNum,
      // started_at is set by a DB trigger or explicitly below
    })
    .select()
    .single();

  if (error) throw new Error(`createRound failed: ${error.message}`);

  // Set started_at to server now() immediately after insert
  // (More accurate: use a Postgres function or trigger)
  await supabase
    .from('rounds')
    .update({ started_at: new Date().toISOString() } as any)
    .eq('id', data.id);

  return data;
}

// ── RECORD CLICK ─────────────────────────────────────────────────────────────
// server_ts is set by Supabase default (now()) — this is the authoritative time.

export async function recordClick(opts: {
  roomId: string;
  roundId: string;
  playerId: string;
  tappedNum: number;
  targetNum: number;
  clientTs: number;
}): Promise<ClickRow> {
  const correct = opts.tappedNum === opts.targetNum;

  const { data, error } = await supabase
    .from('clicks')
    .insert({
      room_id: opts.roomId,
      round_id: opts.roundId,
      player_id: opts.playerId,
      tapped_num: opts.tappedNum,
      correct,
      client_ts: opts.clientTs,
      // server_ts = now() via DB default
    })
    .select()
    .single();

  if (error) throw new Error(`recordClick failed: ${error.message}`);
  return data;
}

// ── RESOLVE ROUND WINNER ─────────────────────────────────────────────────────
// Compare both players' correct clicks by server_ts. Lowest wins.
// Called after both clicks arrive OR after timeout.

export async function resolveRoundWinner(
  roundId: string,
): Promise<{ winner_id: string | null; reaction_ms: number | null }> {
  // Get the round for started_at
  const { data: round } = await supabase
    .from('rounds')
    .select('started_at, winner_id')
    .eq('id', roundId)
    .single();

  if (!round || round.winner_id) {
    // Already resolved
    return { winner_id: round?.winner_id ?? null, reaction_ms: null };
  }

  // Get all correct clicks for this round, ordered by server_ts ASC
  const { data: clicks } = await supabase
    .from('clicks')
    .select('player_id, server_ts, correct')
    .eq('round_id', roundId)
    .eq('correct', true)
    .order('server_ts', { ascending: true })
    .limit(1);

  if (!clicks || clicks.length === 0) {
    // Nobody tapped correctly — no winner
    await supabase
      .from('rounds')
      .update({ winner_id: null, reaction_ms: null } as any)
      .eq('id', roundId);
    return { winner_id: null, reaction_ms: null };
  }

  const winner = clicks[0];
  const startedMs = round.started_at ? new Date(round.started_at).getTime() : 0;
  const clickMs   = new Date(winner.server_ts).getTime();
  const reaction_ms = Math.max(0, clickMs - startedMs);

  // Persist winner
  await supabase
    .from('rounds')
    .update({ winner_id: winner.player_id, reaction_ms } as any)
    .eq('id', roundId);

  return { winner_id: winner.player_id, reaction_ms };
}

// ── GET ROUND BY ID ───────────────────────────────────────────────────────────

export async function getRound(roundId: string): Promise<RoundRow | null> {
  const { data } = await supabase
    .from('rounds')
    .select()
    .eq('id', roundId)
    .single();
  return data ?? null;
}

// ── GET ROUNDS FOR ROOM ───────────────────────────────────────────────────────

export async function getRoundsForRoom(roomId: string): Promise<RoundRow[]> {
  const { data } = await supabase
    .from('rounds')
    .select()
    .eq('room_id', roomId)
    .order('round_number', { ascending: true });
  return data ?? [];
}