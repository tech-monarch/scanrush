interface ScoreBoardProps {
  scoreYou: number;
  scoreOpp: number;
  round: number;
  totalRounds: number;
  playerName?: string;
  opponentName?: string;
}

export function ScoreBoard({
  scoreYou,
  scoreOpp,
  round,
  totalRounds,
  playerName = 'You',
  opponentName = 'Opp',
}: ScoreBoardProps) {
  // Shorten long names so the HUD stays clean
  const shortName  = (n: string) => n.length > 8 ? n.slice(0, 7) + '…' : n;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 100,
        background: 'linear-gradient(to bottom, rgba(11,15,20,0.97) 55%, transparent)',
        padding: '48px 20px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pointerEvents: 'none',
      }}
    >
      {/* You */}
      <div style={{ textAlign: 'left', minWidth: 64 }}>
        <div style={{
          fontSize: 10, color: 'rgba(110,231,255,0.65)',
          letterSpacing: '2px', textTransform: 'uppercase',
          marginBottom: 2, fontFamily: 'system-ui',
        }}>
          {shortName(playerName)}
        </div>
        <div style={{
          fontSize: 44, fontWeight: 700, lineHeight: 1,
          fontFamily: "'Bebas Neue', sans-serif",
          color: '#6EE7FF',
          filter: 'drop-shadow(0 0 14px rgba(110,231,255,0.5))',
        }}>
          {scoreYou}
        </div>
      </div>

      {/* Round */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 10, color: 'rgba(139,152,165,0.5)',
          letterSpacing: '2px', textTransform: 'uppercase',
          fontFamily: 'system-ui', marginBottom: 2,
        }}>
          Round
        </div>
        <div style={{
          fontSize: 22, fontWeight: 700,
          color: '#E6EDF3', fontFamily: 'system-ui',
          letterSpacing: '-0.5px',
        }}>
          {round > 0 ? round : '—'}
          <span style={{ color: 'rgba(139,152,165,0.4)', fontWeight: 400 }}>
            /{totalRounds}
          </span>
        </div>
      </div>

      {/* Opponent */}
      <div style={{ textAlign: 'right', minWidth: 64 }}>
        <div style={{
          fontSize: 10, color: 'rgba(167,139,250,0.65)',
          letterSpacing: '2px', textTransform: 'uppercase',
          marginBottom: 2, fontFamily: 'system-ui',
        }}>
          {shortName(opponentName)}
        </div>
        <div style={{
          fontSize: 44, fontWeight: 700, lineHeight: 1,
          fontFamily: "'Bebas Neue', sans-serif",
          color: '#A78BFA',
          filter: 'drop-shadow(0 0 14px rgba(167,139,250,0.5))',
        }}>
          {scoreOpp}
        </div>
      </div>
    </div>
  );
}
