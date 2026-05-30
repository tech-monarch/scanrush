import { useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: '#0B0F14',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 16, fontFamily: 'system-ui, sans-serif', padding: 32,
      }}
    >
      <div
        style={{
          fontSize: 80,
          fontFamily: "'Bebas Neue', sans-serif",
          background: 'linear-gradient(135deg, #6EE7FF, #A78BFA)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '4px',
        }}
      >
        404
      </div>
      <div style={{ fontSize: 18, fontWeight: 600, color: '#E6EDF3' }}>
        Page not found
      </div>
      <div style={{ fontSize: 14, color: '#8B98A5', textAlign: 'center' }}>
        This room might have expired or the link is wrong.
      </div>
      <button
        onClick={() => navigate('/')}
        style={{
          marginTop: 16, padding: '16px 40px', borderRadius: 14,
          background: 'rgba(110,231,255,0.08)', border: '1px solid rgba(110,231,255,0.25)',
          color: '#6EE7FF', fontSize: 16, fontWeight: 600, cursor: 'pointer',
        }}
      >
        Go Home
      </button>
    </div>
  );
}
