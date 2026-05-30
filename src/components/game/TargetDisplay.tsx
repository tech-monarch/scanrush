// No timer bar — rounds end only when someone taps correctly

interface TargetDisplayProps {
  targetNum: number | null;
  roundNumber: number;
  totalRounds: number;
}

export function TargetDisplay({ targetNum, roundNumber, totalRounds }: TargetDisplayProps) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: 'linear-gradient(to top, rgba(11,15,20,0.97) 60%, transparent)',
        padding: '20px 20px 40px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontSize: 11,
          letterSpacing: '3px',
          textTransform: 'uppercase',
          color: 'rgba(139,152,165,0.7)',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        Find this number
      </div>

      <div
        style={{
          fontSize: 80,
          fontWeight: 900,
          fontFamily: "'Bebas Neue', sans-serif",
          letterSpacing: '6px',
          lineHeight: 1,
          background: 'linear-gradient(135deg, #6EE7FF, #A78BFA)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 24px rgba(110,231,255,0.4))',
          transition: 'all 0.15s ease',
        }}
      >
        {targetNum ?? '—'}
      </div>

      <div
        style={{
          fontSize: 11,
          color: 'rgba(139,152,165,0.4)',
          letterSpacing: '2px',
          fontFamily: 'system-ui',
        }}
      >
        Round {roundNumber} of {totalRounds}
      </div>
    </div>
  );
}
