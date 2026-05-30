import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import { useGameStore } from '../store/gameStore';
import { generateBoard } from '../utils/generateBoard';

function ResultBg({ won }: { won: boolean }) {
  // Seeded so it doesn't re-scatter on re-render
  const nodes = useMemo(() => generateBoard({ count: 28, seed: 999 }), []);
  const color = won ? '#4ADE80' : '#FB7185';
  return (
    <>
      {nodes.map((n) => (
        <span key={n.num} style={{
          position: 'fixed', left: n.x, top: n.y,
          fontSize: n.size + 10,
          fontFamily: "'Bebas Neue', sans-serif",
          color, opacity: 0.05,
          transform: `rotate(${n.rotation}deg)`,
          pointerEvents: 'none', userSelect: 'none', lineHeight: 1,
        }}>
          {n.num}
        </span>
      ))}
    </>
  );
}

export function ResultPage() {
  const navigate = useNavigate();
  const store    = useGameStore();

  const me       = store.me;
  const opponent = store.opponent;
  const myScore  = me?.score  ?? 0;
  const oppScore = opponent?.score ?? 0;
  const myName   = me?.name  ?? 'You';
  const oppName  = opponent?.name ?? 'Opponent';
  const won      = myScore > oppScore;
  const tied     = myScore === oppScore;

  const handlePlayAgain = () => {
    store.resetGame();
    navigate('/create');
  };

  const handleHome = () => {
    store.resetGame();
    navigate('/');
  };

  return (
    <div style={s.screen}>
      <ResultBg won={won} />

      <div style={s.content}>

        <div style={s.resultIcon}>
          {won ? '🏆' : tied ? '🤝' : '😅'}
        </div>

        <div style={{ ...s.resultTitle, color: won ? '#4ADE80' : tied ? '#6EE7FF' : '#FB7185' }}>
          {won ? 'You Win!' : tied ? 'Tie Game' : 'You Lost'}
        </div>

        <div style={s.resultSub}>
          {won
            ? 'Lightning fast. Well played.'
            : tied
              ? 'Too close to call.'
              : 'Better luck next time.'}
        </div>

        {/* Round history */}
        {store.roundHistory.length > 0 && (
          <div style={s.historyCard}>
            <div style={s.historyLabel}>Round by Round</div>
            {store.roundHistory.map((r) => {
              const iWon = r.winnerId === store.myId;
              const noWinner = r.winnerId === null;
              return (
                <div key={r.roundNumber} style={s.historyRow}>
                  <span style={s.historyRound}>R{r.roundNumber}</span>
                  <span style={s.historyTarget}>Find: {r.targetNum}</span>
                  <span style={{
                    ...s.historyResult,
                    color: noWinner ? '#8B98A5' : iWon ? '#4ADE80' : '#FB7185',
                  }}>
                    {noWinner ? '—' : iWon ? `✓ ${myName}` : `✓ ${oppName}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Score cards */}
        <div style={s.scoreRow}>
          <div style={{
            ...s.scoreCard,
            borderColor: won ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.06)',
            background:  won ? 'rgba(74,222,128,0.06)' : 'rgba(255,255,255,0.03)',
          }}>
            <div style={s.scoreLabel}>{myName}</div>
            <div style={{ ...s.scoreNum, color: won ? '#4ADE80' : '#E6EDF3' }}>
              {myScore}
            </div>
          </div>

          <div style={s.scoreDivider}>vs</div>

          <div style={{
            ...s.scoreCard,
            borderColor: !won && !tied ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.06)',
            background:  !won && !tied ? 'rgba(74,222,128,0.06)' : 'rgba(255,255,255,0.03)',
          }}>
            <div style={s.scoreLabel}>{oppName}</div>
            <div style={{ ...s.scoreNum, color: !won && !tied ? '#4ADE80' : '#8B98A5' }}>
              {oppScore}
            </div>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        <button style={s.btnPrimary} onClick={handlePlayAgain}>Play Again</button>
        <button style={s.btnSecondary} onClick={handleHome}>Home</button>

      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  screen:       { position: 'fixed', inset: 0, background: '#0B0F14', overflow: 'hidden', fontFamily: 'system-ui, sans-serif' },
  content:      { position: 'relative', zIndex: 10, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '72px 24px 48px', gap: 14, overflowY: 'auto' },
  resultIcon:   { fontSize: 68, lineHeight: 1 },
  resultTitle:  { fontSize: 54, fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '3px', lineHeight: 1, filter: 'drop-shadow(0 0 24px currentColor)' },
  resultSub:    { fontSize: 14, color: '#8B98A5', textAlign: 'center' },
  historyCard:  { width: '100%', background: '#1A2230', borderRadius: 16, padding: '14px 16px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 10 },
  historyLabel: { fontSize: 11, color: '#8B98A5', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 2 },
  historyRow:   { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  historyRound: { fontSize: 12, color: '#8B98A5', fontWeight: 600, width: 28 },
  historyTarget:{ fontSize: 12, color: '#E6EDF3' },
  historyResult:{ fontSize: 12, fontWeight: 600, textAlign: 'right' },
  scoreRow:     { display: 'flex', alignItems: 'center', gap: 12, width: '100%' },
  scoreCard:    { flex: 1, padding: '18px 14px', borderRadius: 16, border: '1px solid', textAlign: 'center' },
  scoreLabel:   { fontSize: 11, color: '#8B98A5', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8 },
  scoreNum:     { fontSize: 52, fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '2px', lineHeight: 1 },
  scoreDivider: { fontSize: 12, color: 'rgba(139,152,165,0.35)', fontWeight: 500 },
  btnPrimary:   { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(110,231,255,0.1)', border: '1px solid rgba(110,231,255,0.3)', color: '#6EE7FF', fontSize: 17, fontWeight: 600, cursor: 'pointer', minHeight: 56 },
  btnSecondary: { width: '100%', padding: '16px 0', borderRadius: 16, background: 'transparent', border: '1px solid rgba(255,255,255,0.07)', color: '#8B98A5', fontSize: 15, cursor: 'pointer', minHeight: 50 },
};
