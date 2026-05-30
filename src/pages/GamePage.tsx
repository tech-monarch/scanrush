import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameBoard } from '../components/game/GameBoard';
import { TargetDisplay } from '../components/game/TargetDisplay';
import { ScoreBoard } from '../components/game/ScoreBoard';
import { useGameStore } from '../store/gameStore';
import { useRoom } from '../hooks/useRoom';
import { getPlayerIdentity } from '../services/playerService';
import { FONTS_URL } from '../utils/randomStyle';

export function GamePage() {
  const navigate = useNavigate();
  const store    = useGameStore();
  const [countdown, setCountdown] = useState<number | null>(null);

  // Bootstrap identity if not already set
  useEffect(() => {
    if (!store.myId) {
      const { id, name } = getPlayerIdentity();
      store.setIdentity(id, name);
    }
    // Load fonts
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONTS_URL;
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const roomId = store.room?.id ?? '';
  const { phase, me, opponent, targetNum, currentRound, totalRounds, foundNum, tapNumber, leave } = useRoom(roomId);

  // Countdown animation when phase = 'countdown'
  useEffect(() => {
    if (phase !== 'countdown') { setCountdown(null); return; }
    setCountdown(3);
    const t1 = setTimeout(() => setCountdown(2), 500);
    const t2 = setTimeout(() => setCountdown(1), 1000);
    const t3 = setTimeout(() => setCountdown(null), 1500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [phase, currentRound]);

  // If no room in store, go home
  useEffect(() => {
    if (!store.room && !store.myId) navigate('/');
  }, [store.room, store.myId, navigate]);

  const handleCorrectTap = useCallback((num: number, clientTime: number) => {
    tapNumber(num, clientTime);
  }, [tapNumber]);

  const handleWrongTap = useCallback((_num: number) => {
    // Visual feedback handled inside NumberNode (shake animation)
  }, []);

  const isPlaying  = phase === 'playing';
  const isRoundEnd = phase === 'round_end';

  const myScore  = me?.score  ?? 0;
  const oppScore = opponent?.score ?? 0;
  const myName   = me?.name  ?? 'You';
  const oppName  = opponent?.name ?? 'Opponent';

  // Who won the last round?
  const lastWinnerId = store.lastRoundWinnerId;
  const iWonLastRound = lastWinnerId === store.myId;
  const oppWonLastRound = lastWinnerId !== null && lastWinnerId !== store.myId;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0B0F14', overflow: 'hidden' }}>

      {/* ── GAME BOARD — numbers all over the screen ── */}
      <GameBoard
        targetNum={isPlaying ? targetNum : null}
        // seed = currentRound so both players generate identical board
        roundSeed={currentRound}
        onCorrectTap={handleCorrectTap}
        onWrongTap={handleWrongTap}
        disabled={!isPlaying}
        // foundNum tells the board which number to pulse green on BOTH screens
        foundNum={isRoundEnd ? foundNum : null}
      />

      {/* ── TOP HUD ── */}
      <ScoreBoard
        scoreYou={myScore}
        scoreOpp={oppScore}
        round={currentRound}
        totalRounds={totalRounds}
        playerName={myName}
        opponentName={oppName}
      />

      {/* ── BOTTOM HUD — target number, no timer ── */}
      {(isPlaying || isRoundEnd) && (
        <TargetDisplay
          targetNum={targetNum}
          roundNumber={currentRound}
          totalRounds={totalRounds}
        />
      )}

      {/* ── COUNTDOWN OVERLAY ── */}
      {phase === 'countdown' && countdown !== null && (
        <div style={styles.overlay}>
          <div style={styles.countdownNum}>{countdown}</div>
          <div style={styles.countdownSub}>Get ready…</div>
        </div>
      )}

      {/* ── ROUND END RESULT ── */}
      {isRoundEnd && (
        <div style={styles.roundEndOverlay}>
          <div style={{
            ...styles.roundEndText,
            color: iWonLastRound ? '#4ADE80' : oppWonLastRound ? '#FB7185' : '#8B98A5',
          }}>
            {iWonLastRound
              ? '✓ You got it!'
              : oppWonLastRound
                ? `${oppName} got it!`
                : 'No winner'}
          </div>
          {store.lastRoundReactionMs && (
            <div style={styles.reactionMs}>
              {Math.round(store.lastRoundReactionMs)}ms
            </div>
          )}
        </div>
      )}

      {/* ── LEAVE BUTTON (top-left, small) ── */}
      <button onClick={leave} style={styles.leaveBtn}>✕</button>

    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 200,
    background: 'rgba(11,15,20,0.85)',
    backdropFilter: 'blur(6px)',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  countdownNum: {
    fontSize: 140,
    fontFamily: "'Bebas Neue', sans-serif",
    letterSpacing: '4px', lineHeight: 1,
    background: 'linear-gradient(135deg, #6EE7FF, #A78BFA)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    filter: 'drop-shadow(0 0 40px rgba(110,231,255,0.5))',
  },
  countdownSub: {
    fontSize: 14, color: 'rgba(139,152,165,0.6)',
    letterSpacing: '3px', textTransform: 'uppercase',
    fontFamily: 'system-ui',
  },
  roundEndOverlay: {
    position: 'fixed', inset: 0, zIndex: 150,
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    gap: 8, pointerEvents: 'none',
  },
  roundEndText: {
    fontSize: 38,
    fontFamily: "'Bebas Neue', sans-serif",
    letterSpacing: '2px',
    filter: 'drop-shadow(0 0 20px currentColor)',
  },
  reactionMs: {
    fontSize: 15,
    color: 'rgba(110,231,255,0.65)',
    fontFamily: 'system-ui',
    fontWeight: 500,
    letterSpacing: '2px',
  },
  leaveBtn: {
    position: 'fixed', top: 52, left: 16, zIndex: 200,
    width: 36, height: 36, borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.08)',
    background: 'rgba(11,15,20,0.7)',
    color: 'rgba(139,152,165,0.6)',
    fontSize: 14, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
};