import { create } from 'zustand';
import type { RoomRow } from '../types/database';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type GamePhase =
  | 'idle'
  | 'lobby'
  | 'countdown'
  | 'playing'
  | 'round_end'
  | 'game_end';

export interface PlayerInfo {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isReady: boolean;
  isOnline: boolean;
}

export interface RoundSummary {
  roundNumber: number;
  targetNum: number;
  winnerId: string | null;
  reactionMs: number | null;
}

interface GameStore {
  // Identity
  myId: string;
  myName: string;

  // Room
  room: RoomRow | null;
  channel: RealtimeChannel | null;

  // Players
  me: PlayerInfo | null;
  opponent: PlayerInfo | null;

  // Round state
  phase: GamePhase;
  currentRound: number;
  totalRounds: number;
  targetNum: number | null;
  currentRoundId: string | null;
  roundHistory: RoundSummary[];

  // The number that was correctly found this round (shown as green pulse on both screens)
  foundNum: number | null;

  // Last round result
  lastRoundWinnerId: string | null;
  lastRoundReactionMs: number | null;

  // Actions
  setIdentity: (id: string, name: string) => void;
  setRoom: (room: RoomRow) => void;
  setChannel: (channel: RealtimeChannel | null) => void;
  setMe: (me: PlayerInfo) => void;
  setOpponent: (opp: PlayerInfo | null) => void;
  setOpponentReady: (ready: boolean) => void;
  setOpponentOnline: (online: boolean) => void;
  setPhase: (phase: GamePhase) => void;
  startRound: (opts: { roundNumber: number; targetNum: number; roundId: string }) => void;
  endRound: (opts: { winnerId: string | null; reactionMs: number | null; foundNum: number | null }) => void;
  incrementMyScore: () => void;
  incrementOpponentScore: () => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  myId: '',
  myName: '',
  room: null,
  channel: null,
  me: null,
  opponent: null,
  phase: 'idle',
  currentRound: 0,
  totalRounds: 5,
  targetNum: null,
  currentRoundId: null,
  roundHistory: [],
  foundNum: null,
  lastRoundWinnerId: null,
  lastRoundReactionMs: null,

  setIdentity: (id, name) => set({ myId: id, myName: name }),

  setRoom: (room) =>
    set((s) => {
      const isHost   = s.myId === room.host_id;
      const myScore  = isHost ? room.host_score  : room.guest_score;
      const oppScore = isHost ? room.guest_score : room.host_score;

      // During active gameplay, keep locally-incremented scores — the DB
      // write is async and the realtime update arrives slightly after the
      // local increment, causing scores to flicker/reset if we overwrite.
      const gameActive = s.phase === 'playing' || s.phase === 'round_end' || s.phase === 'countdown';
      const keepScores = gameActive && s.me !== null;

      // Don't let a room status change overwrite an active game phase either
      const newPhase = gameActive ? s.phase : roomStatusToPhase(room.status);

      return {
        room,
        totalRounds: room.total_rounds,
        currentRound: room.current_round > 0 ? room.current_round : s.currentRound,
        phase: newPhase,
        me:       s.me       ? { ...s.me,      score: keepScores ? s.me.score      : myScore  } : s.me,
        opponent: s.opponent ? { ...s.opponent, score: keepScores ? s.opponent.score : oppScore } : s.opponent,
      };
    }),

  setChannel: (channel) => set({ channel }),
  setMe: (me) => set({ me }),
  setOpponent: (opponent) => set({ opponent }),
  setOpponentReady: (ready) =>
    set((s) => s.opponent ? { opponent: { ...s.opponent, isReady: ready } } : {}),
  setOpponentOnline: (online) =>
    set((s) => s.opponent ? { opponent: { ...s.opponent, isOnline: online } } : {}),
  setPhase: (phase) => set({ phase }),

  startRound: ({ roundNumber, targetNum, roundId }) =>
    set({
      phase: 'playing',
      currentRound: roundNumber,
      targetNum,
      currentRoundId: roundId,
      foundNum: null,
      lastRoundWinnerId: null,
      lastRoundReactionMs: null,
    }),

  endRound: ({ winnerId, reactionMs, foundNum }) =>
    set((s) => ({
      phase: 'round_end',
      foundNum,
      lastRoundWinnerId: winnerId,
      lastRoundReactionMs: reactionMs,
      roundHistory: [
        ...s.roundHistory,
        {
          roundNumber: s.currentRound,
          targetNum: s.targetNum ?? 0,
          winnerId,
          reactionMs,
        },
      ],
    })),

  incrementMyScore: () =>
    set((s) => s.me ? { me: { ...s.me, score: s.me.score + 1 } } : {}),

  incrementOpponentScore: () =>
    set((s) => s.opponent ? { opponent: { ...s.opponent, score: s.opponent.score + 1 } } : {}),

  resetGame: () =>
    set({
      room: null, channel: null, me: null, opponent: null,
      phase: 'idle', currentRound: 0, totalRounds: 5,
      targetNum: null, currentRoundId: null,
      roundHistory: [], foundNum: null,
      lastRoundWinnerId: null, lastRoundReactionMs: null,
    }),
}));

function roomStatusToPhase(status: RoomRow['status']): GamePhase {
  switch (status) {
    case 'waiting':   return 'lobby';
    case 'countdown': return 'countdown';
    case 'playing':   return 'playing';
    case 'finished':  return 'game_end';
    default:          return 'idle';
  }
}