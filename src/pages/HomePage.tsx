import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateBoard } from '../utils/generateBoard';

const FONTS = ["'Bebas Neue'", "'Russo One'", "'Bungee'", "'Abril Fatface'", "'Press Start 2P'", "'Titan One'"];
const COLORS = ['#6EE7FF', '#A78BFA', '#4ADE80', '#FB7185', '#FBB040', '#2DD4BF'];

function BackgroundNumbers() {
  const nodes = useMemo(() => generateBoard({ count: 35, seed: 42 }), []);
  return (
    <>
      {nodes.map((n) => (
        <span key={n.num} style={{
          position: 'fixed', left: n.x, top: n.y,
          fontSize: n.size + 14,
          fontFamily: FONTS[n.num % FONTS.length],
          color: COLORS[n.num % COLORS.length],
          opacity: 0.04 + (n.num % 5) * 0.01,
          transform: `rotate(${n.rotation}deg)`,
          pointerEvents: 'none', userSelect: 'none', lineHeight: 1,
        }}>
          {n.num}
        </span>
      ))}
    </>
  );
}

export function HomePage() {
  const navigate = useNavigate();

  return (
    <div style={s.screen}>
      <BackgroundNumbers />

      <div style={s.content}>
        <div style={s.logo}>ScanRush</div>

        <p style={s.tagline}>Race · Tap · Win</p>

        <p style={s.desc}>
          1v1 realtime reaction game.{'\n'}
          Both players see the same board.{'\n'}
          First to tap the number wins the round.
        </p>

        <div style={s.buttons}>
          <button style={s.btnPrimary} onClick={() => navigate('/create')}>
            Create Room
          </button>
          <button style={s.btnSecondary} onClick={() => navigate('/join')}>
            Join Room
          </button>
        </div>

        <p style={s.footer}>No account needed · Share a code · Play instantly</p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  screen:  { position: 'fixed', inset: 0, background: '#0B0F14', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  content: { position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '0 32px', width: '100%', maxWidth: 420 },
  logo:    { fontSize: 76, fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '6px', background: 'linear-gradient(135deg, #6EE7FF 0%, #A78BFA 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 40px rgba(110,231,255,0.3))', lineHeight: 1 },
  tagline: { fontSize: 13, color: 'rgba(139,152,165,0.7)', letterSpacing: '4px', textTransform: 'uppercase', fontFamily: 'system-ui', marginBottom: 4 },
  desc:    { fontSize: 14, color: 'rgba(139,152,165,0.55)', textAlign: 'center', lineHeight: 1.8, fontFamily: 'system-ui', whiteSpace: 'pre-line', marginBottom: 12 },
  buttons: { display: 'flex', flexDirection: 'column', gap: 10, width: '100%' },
  btnPrimary:   { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(110,231,255,0.08)', border: '1px solid rgba(110,231,255,0.25)', color: '#6EE7FF', fontSize: 17, fontWeight: 600, cursor: 'pointer', fontFamily: 'system-ui', minHeight: 56 },
  btnSecondary: { width: '100%', padding: '16px 0', borderRadius: 16, background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: '#8B98A5', fontSize: 15, cursor: 'pointer', fontFamily: 'system-ui', minHeight: 52 },
  footer:  { fontSize: 11, color: 'rgba(139,152,165,0.3)', letterSpacing: '1px', fontFamily: 'system-ui', marginTop: 8, textAlign: 'center' },
};
