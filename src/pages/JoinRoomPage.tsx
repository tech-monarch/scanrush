import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { joinRoom } from '../services/roomService';
import { getPlayerIdentity } from '../services/playerService';
import { useGameStore } from '../store/gameStore';

export function JoinRoomPage() {
  const navigate  = useNavigate();
  const store     = useGameStore();
  const [code, setCode]       = useState('');
  const [error, setError]     = useState('');
  const [joining, setJoining] = useState(false);

  const handleJoin = async () => {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 2) { setError('Enter a valid room code'); return; }

    setError('');
    setJoining(true);

    try {
      const { id, name } = getPlayerIdentity();

      const room = await joinRoom({
        code:      trimmed,
        guestId:   id,
        guestName: name,
      });

      // Seed store
      store.setIdentity(id, name);
      store.setRoom(room);
      store.setMe({
        id, name,
        score:    0,
        isHost:   false,
        isReady:  false,
        isOnline: true,
      });

      // Host is already in lobby — go join them
      store.setOpponent({
        id:       room.host_id,
        name:     room.host_name,
        score:    0,
        isHost:   true,
        isReady:  false,
        isOnline: true,
      });

      navigate(`/lobby/${room.code}`);
    } catch (err: any) {
      setError(err.message ?? 'Room not found. Check the code.');
      setJoining(false);
    }
  };

  return (
    <div style={s.screen}>
      <div style={s.header}>
        <button onClick={() => navigate('/')} style={s.backBtn}>←</button>
        <span style={s.headerTitle}>Join Room</span>
        <div style={{ width: 40 }} />
      </div>

      <div style={s.content}>
        <p style={s.hint}>Enter the room code your opponent shared with you</p>

        <input
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
            setError('');
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') handleJoin(); }}
          placeholder="AB12"
          maxLength={6}
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          style={s.codeInput}
        />

        {error && <div style={s.errorMsg}>{error}</div>}

        <div style={{ flex: 1 }} />

        <button
          style={joining || !code.trim() ? s.btnDisabled : s.btnPrimary}
          onClick={handleJoin}
          disabled={joining || !code.trim()}
        >
          {joining ? 'Joining…' : 'Join Game'}
        </button>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  screen:      { position: 'fixed', inset: 0, background: '#0B0F14', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' },
  header:      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '52px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' },
  backBtn:     { width: 40, height: 40, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'transparent', color: '#8B98A5', fontSize: 20, cursor: 'pointer' },
  headerTitle: { fontSize: 17, fontWeight: 600, color: '#E6EDF3' },
  content:     { flex: 1, display: 'flex', flexDirection: 'column', gap: 20, padding: '40px 24px 48px' },
  hint:        { fontSize: 14, color: '#8B98A5', textAlign: 'center', lineHeight: 1.6 },
  codeInput:   {
    width: '100%', padding: '22px 24px',
    fontSize: 36, fontFamily: "'Bebas Neue', sans-serif",
    letterSpacing: '10px', textAlign: 'center',
    background: '#1A2230', border: '1px solid rgba(110,231,255,0.2)',
    borderRadius: 16, color: '#6EE7FF', outline: 'none',
    caretColor: '#6EE7FF',
  },
  errorMsg:    { background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.2)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#FB7185', textAlign: 'center' },
  btnPrimary:  { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(110,231,255,0.1)', border: '1px solid rgba(110,231,255,0.3)', color: '#6EE7FF', fontSize: 17, fontWeight: 600, cursor: 'pointer', minHeight: 56 },
  btnDisabled: { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: '#8B98A5', fontSize: 17, cursor: 'not-allowed', minHeight: 56 },
};
