import { supabase } from './supabaseClient';
import type { RoomRow } from '../types/database';

function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits  = '0123456789';
  const l = () => letters[Math.floor(Math.random() * letters.length)];
  const d = () => digits[Math.floor(Math.random() * digits.length)];
  return `${l()}${l()}${d()}${d()}`;
}

export interface CreateRoomOptions {
  hostId: string;
  hostName: string;
  totalRounds?: number;
}

export async function createRoom(opts: CreateRoomOptions): Promise<RoomRow> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();

    const { data, error } = await supabase
      .from('rooms')
      .insert({
        code,
        host_id:      opts.hostId,
        host_name:    opts.hostName,
        total_rounds: opts.totalRounds ?? 5,
        status:       'waiting',
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') continue;
      throw new Error(`Failed to create room: ${error.message}`);
    }

    return data as RoomRow;
  }
  throw new Error('Could not generate a unique room code. Try again.');
}

export interface JoinRoomOptions {
  code: string;
  guestId: string;
  guestName: string;
}

export async function joinRoom(opts: JoinRoomOptions): Promise<RoomRow> {
  const { data: room, error: fetchErr } = await supabase
    .from('rooms')
    .select()
    .eq('code', opts.code.toUpperCase())
    .single();

  if (fetchErr || !room) throw new Error('Room not found. Check the code and try again.');

  const r = room as RoomRow;
  if (r.status !== 'waiting') throw new Error('This game has already started.');
  if (r.guest_id)             throw new Error('Room is full.');

  const { data: updated, error: updateErr } = await supabase
    .from('rooms')
    .update({ guest_id: opts.guestId, guest_name: opts.guestName })
    .eq('id', r.id)
    .eq('status', 'waiting')
    .select()
    .single();

  if (updateErr || !updated) throw new Error('Could not join — room may have just filled up.');
  return updated as RoomRow;
}

export async function getRoomByCode(code: string): Promise<RoomRow | null> {
  const { data } = await supabase
    .from('rooms')
    .select()
    .eq('code', code.toUpperCase())
    .single();
  return data ? (data as RoomRow) : null;
}

export async function startRoomGame(roomId: string): Promise<void> {
  const { error } = await supabase
    .from('rooms')
    .update({ status: 'countdown', current_round: 1 })
    .eq('id', roomId);
  if (error) throw new Error(`startRoomGame failed: ${error.message}`);
}

export async function leaveRoom(roomId: string, playerId: string): Promise<void> {
  const { data } = await supabase
    .from('rooms')
    .select('host_id')
    .eq('id', roomId)
    .single();

  if (!data) return;
  const room = data as Pick<RoomRow, 'host_id'>;

  if (room.host_id === playerId) {
    await supabase.from('rooms').delete().eq('id', roomId);
  } else {
    await supabase
      .from('rooms')
      .update({ guest_id: null, guest_name: null, status: 'waiting' })
      .eq('id', roomId);
  }
}