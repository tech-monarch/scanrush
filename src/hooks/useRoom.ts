import { useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import {
  subscribeToRoom,
  broadcastToRoom,
  unsubscribeChannel,
  type BroadcastEvent,
  type PresenceState,
} from '../services/realtimeService';
import { createRound, resolveRoundWinner, recordClick } from '../services/roundService';
import { startRoomGame, leaveRoom } from '../services/roomService';
import { supabase } from '../services/supabaseClient';
import type { RoomRow, RoundRow } from '../types/database';

const ROUND_END_WAIT = 800;  // ms to show green pulse before next round
const COUNTDOWN_MS   = 1500; // 3-2-1 before tap (500ms per tick)

export function useRoom(roomId: string) {
  const navigate    = useNavigate();
  const store       = useGameStore();
  const channelRef  = useRef(store.channel);
  const resolvedRef = useRef<string | null>(null);
  // Use refs for callbacks so the subscribe useEffect doesn't need them as deps
  const storeRef    = useRef(store);
  storeRef.current  = store;

  useEffect(() => { channelRef.current = store.channel; }, [store.channel]);

  // ── SUBSCRIBE ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!roomId || !store.myId) return;

    // React StrictMode double-invokes effects in dev. The async cleanup from
    // the first run may not finish before the second run starts, leaving a
    // subscribed channel that rejects new listeners. Kill any existing channel
    // for this room synchronously before creating a new one.
    const channelName = `room:${roomId}`;
    const existing = supabase.getChannels().find(
      (ch) => ch.topic === `realtime:${channelName}`,
    );
    if (existing) supabase.removeChannel(existing);

    const channel = subscribeToRoom({
      roomId,
      playerId: store.myId,

      // Presence setup — passed here so it's registered BEFORE .subscribe()
      presenceState: {
        player_id: store.myId,
        name:      store.myName,
        joined_at: Date.now(),
      },
      onPresenceSync: (presences: PresenceState[]) => {
        const oppOnline = presences.some((p) => p.player_id !== storeRef.current.myId);
        storeRef.current.setOpponentOnline(oppOnline);
      },

      onRoomChange: (room: RoomRow) => {
        const s = storeRef.current;
        s.setRoom(room);
        const isHost = s.myId === room.host_id;

        // Opponent joined
        if (room.guest_id && !s.opponent) {
          s.setOpponent({
            id:       room.guest_id,
            name:     room.guest_name ?? 'Opponent',
            score:    0,
            isHost:   false,
            isReady:  false,
            isOnline: true,
          });
        }

        if (room.status === 'finished') {
          navigate('/result');
          return;
        }

        // Host fires the round after countdown
        if (room.status === 'countdown' && isHost) {
          setTimeout(() => hostFireRound(room), COUNTDOWN_MS);
        }
      },

      onRoundChange: (round: RoundRow) => {
        const s = storeRef.current;
        // Fallback: if broadcast missed, DB update still resolves round
        if (round.winner_id && s.phase === 'playing' && resolvedRef.current !== round.id) {
          resolvedRef.current = round.id;
          const iWon = round.winner_id === s.myId;
          s.endRound({ winnerId: round.winner_id, reactionMs: round.reaction_ms, foundNum: s.targetNum });
          if (iWon) s.incrementMyScore();
          else      s.incrementOpponentScore();
        }
      },

      onBroadcast: (event: BroadcastEvent) => {
        const s = storeRef.current;
        switch (event.type) {

          case 'player_ready':
            if (event.payload.player_id !== s.myId) s.setOpponentReady(true);
            break;

          case 'round_start':
            resolvedRef.current = null;
            s.startRound({
              roundNumber: event.payload.round_number,
              targetNum:   event.payload.target_num,
              roundId:     event.payload.round_id,
            });
            break;

          // Correct tap received — show green pulse on BOTH screens immediately
          case 'correct_tap': {
            if (resolvedRef.current === event.payload.found_num.toString()) break;
            resolvedRef.current = event.payload.found_num.toString();
            s.endRound({
              winnerId:   event.payload.player_id,
              reactionMs: null,
              foundNum:   event.payload.found_num,
            });
            if (event.payload.player_id === s.myId) s.incrementMyScore();
            else                                     s.incrementOpponentScore();

            // HOST must advance the round regardless of who tapped correctly.
            // Previously this only ran inside tapNumber (only when host tapped).
            // Now host listens here too — covering the case where guest wins.
            const isHostAdvancing = s.myId === s.room?.host_id;
            if (isHostAdvancing && s.room && s.currentRoundId) {
              const roomSnap    = s.room;
              const roundIdSnap = s.currentRoundId;
              const roundSnap   = s.currentRound;
              const ch          = channelRef.current;
              resolveRoundWinner(roundIdSnap).then((result) => {
                const isLast = roundSnap >= roomSnap.total_rounds;
                setTimeout(async () => {
                  if (isLast) {
                    await supabase.from('rooms').update({ status: 'finished' } as any).eq('id', roomSnap.id);
                    if (ch) await broadcastToRoom(ch, { type: 'game_end', payload: { winner_id: result.winner_id } });
                  } else {
                    await supabase.from('rooms')
                      .update({ status: 'countdown', current_round: roundSnap + 1 } as any)
                      .eq('id', roomSnap.id);
                  }
                }, ROUND_END_WAIT);
              });
            }
            break;
          }

          case 'game_end':
            s.setPhase('game_end');
            navigate('/result');
            break;

          case 'player_left':
            s.setOpponentOnline(false);
            break;
        }
      },
    });

    store.setChannel(channel);

    return () => {
      unsubscribeChannel(channel);
      store.setChannel(null);
    };
    // Only re-subscribe if the actual room or player changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, store.myId]);

  // ── HOST: CREATE ROUND IN DB + BROADCAST ──────────────────────────────────
  const hostFireRound = useCallback(async (room: RoomRow) => {
    const roundNumber = room.current_round;
    const targetNum   = Math.floor(Math.random() * 50) + 1;
    const round       = await createRound(room.id, roundNumber, targetNum);
    const ch          = channelRef.current;
    if (!ch) return;
    await broadcastToRoom(ch, {
      type: 'round_start',
      payload: { round_number: roundNumber, target_num: targetNum, round_id: round.id },
    });
  }, []);

  // ── TAP A NUMBER ─────────────────────────────────────────────────────────
  const tapNumber = useCallback(async (tappedNum: number, clientTs: number) => {
    const s = storeRef.current;
    const { room, currentRoundId, targetNum, myId, me, phase } = s;
    if (!room || !currentRoundId || !targetNum || phase !== 'playing') return;

    const correct = tappedNum === targetNum;
    await recordClick({ roomId: room.id, roundId: currentRoundId, playerId: myId, tappedNum, targetNum, clientTs });
    if (!correct) return;

    // Broadcast immediately — both screens pulse green at the same time
    const ch = channelRef.current;
    if (ch) {
      await broadcastToRoom(ch, {
        type: 'correct_tap',
        payload: { player_id: myId, found_num: tappedNum, winner_name: me?.name ?? 'Player' },
      });
    }

    // Advancing the round is handled in the correct_tap broadcast handler above.
    // Both host and guest receive that broadcast (self: true), so the host
    // always advances — whether they tapped or the opponent did.
  }, []);

  // ── SIGNAL READY ─────────────────────────────────────────────────────────
  const signalReady = useCallback(async () => {
    const ch = channelRef.current;
    if (!ch) return;
    await broadcastToRoom(ch, {
      type: 'player_ready',
      payload: { player_id: storeRef.current.myId },
    });
  }, []);

  // ── TRIGGER GAME START (host only, after both ready) ─────────────────────
  const triggerGameStart = useCallback(async () => {
    const room = storeRef.current.room;
    if (!room) return;
    await startRoomGame(room.id);
  }, []);

  // ── LEAVE ────────────────────────────────────────────────────────────────
  const leave = useCallback(async () => {
    const s  = storeRef.current;
    const ch = channelRef.current;
    if (ch) await broadcastToRoom(ch, { type: 'player_left', payload: { player_id: s.myId } });
    if (s.room) await leaveRoom(s.room.id, s.myId);
    s.resetGame();
    navigate('/');
  }, [navigate]);

  return {
    phase:               store.phase,
    me:                  store.me,
    opponent:            store.opponent,
    room:                store.room,
    targetNum:           store.targetNum,
    currentRound:        store.currentRound,
    totalRounds:         store.totalRounds,
    foundNum:            store.foundNum,
    lastRoundWinnerId:   store.lastRoundWinnerId,
    lastRoundReactionMs: store.lastRoundReactionMs,
    triggerGameStart,
    tapNumber,
    signalReady,
    leave,
  };
}