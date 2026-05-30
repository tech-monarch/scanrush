import { supabase } from './supabaseClient';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { RoomRow, RoundRow } from '../types/database';

export type BroadcastEvent =
  | { type: 'player_ready';  payload: { player_id: string } }
  | { type: 'round_start';   payload: { round_number: number; target_num: number; round_id: string } }
  | { type: 'correct_tap';   payload: { player_id: string; found_num: number; winner_name: string } }
  | { type: 'round_end';     payload: { winner_id: string | null; winner_name: string | null; reaction_ms: number | null; round_number: number } }
  | { type: 'game_end';      payload: { winner_id: string | null } }
  | { type: 'player_left';   payload: { player_id: string } };

export type BroadcastHandler = (event: BroadcastEvent) => void;

export interface PresenceState {
  player_id: string;
  name: string;
  joined_at: number;
}

export interface RoomChannelOptions {
  roomId: string;
  playerId: string;
  // Presence — registered BEFORE subscribe() so pass it in here
  presenceState: PresenceState;
  onPresenceSync: (presences: PresenceState[]) => void;
  onRoomChange: (room: RoomRow) => void;
  onRoundChange: (round: RoundRow) => void;
  onBroadcast: BroadcastHandler;
}

/**
 * Creates a Supabase realtime channel and registers ALL listeners
 * (postgres_changes, broadcast, presence) BEFORE calling .subscribe().
 * 
 * Supabase JS v2 throws if you add listeners after subscribe().
 */
export function subscribeToRoom(opts: RoomChannelOptions): RealtimeChannel {
  const channel = supabase.channel(`room:${opts.roomId}`, {
    config: {
      broadcast: { self: true },
      presence:  { key: opts.playerId },
    },
  });

  // ── 1. DB changes: rooms ─────────────────────────────────────────────────
  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${opts.roomId}` },
    (payload) => {
      if (payload.new && Object.keys(payload.new).length > 0) {
        opts.onRoomChange(payload.new as RoomRow);
      }
    },
  );

  // ── 2. DB changes: rounds ────────────────────────────────────────────────
  channel.on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'rounds', filter: `room_id=eq.${opts.roomId}` },
    (payload) => {
      if (payload.new && Object.keys(payload.new).length > 0) {
        opts.onRoundChange(payload.new as RoundRow);
      }
    },
  );

  // ── 3. Broadcast (game events) ───────────────────────────────────────────
  channel.on('broadcast', { event: '*' }, ({ event, payload }) => {
    if (event && payload) {
      opts.onBroadcast({ type: event, payload } as BroadcastEvent);
    }
  });

  // ── 4. Presence — MUST be registered before .subscribe() ────────────────
  channel.on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState<PresenceState>();
    const all   = Object.values(state).flat();
    opts.onPresenceSync(all);
  });

  channel.on('presence', { event: 'join' }, () => {
    const state = channel.presenceState<PresenceState>();
    const all   = Object.values(state).flat();
    opts.onPresenceSync(all);
  });

  channel.on('presence', { event: 'leave' }, () => {
    const state = channel.presenceState<PresenceState>();
    const all   = Object.values(state).flat();
    opts.onPresenceSync(all);
  });

  // ── 5. Subscribe — nothing can be added after this ───────────────────────
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      // Track our own presence only after successfully subscribed
      channel.track(opts.presenceState);
    }
  });

  return channel;
}

export async function broadcastToRoom(
  channel: RealtimeChannel,
  event: BroadcastEvent,
): Promise<void> {
  await channel.send({
    type: 'broadcast',
    event: event.type,
    payload: event.payload,
  });
}

export async function unsubscribeChannel(channel: RealtimeChannel): Promise<void> {
  await channel.untrack();
  await supabase.removeChannel(channel);
}