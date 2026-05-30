import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom } from '../services/roomService';
import { getPlayerIdentity } from '../services/playerService';
import { useGameStore } from '../store/gameStore';

export function CreateRoomPage() {
  const navigate  = useNavigate();
  const store     = useGameStore();
  const [rounds, setRounds]     = useState(5);
  const [creating, setCreating] = useState(false);
  const [error, setError]       = useState('');

  const handleCreate = async () => {
    setCreating(true);
    setError('');
    try {
      const { id, name } = getPlayerIdentity();

      // Persist identity into store
      store.setIdentity(id, name);

      const room = await createRoom({
        hostId:   id,
        hostName: name,
        totalRounds: rounds,
        // No round_duration_ms — rounds end on correct tap, not timer
        roundDurationMs: 99999,
      });

      // Seed the store with room + host player info
      store.setRoom(room);
      store.setMe({
        id, name,
        score:    0,
        isHost:   true,
        isReady:  false,
        isOnline: true,
      });

      navigate(`/lobby/${room.code}`);
    } catch (err: any) {
      setError(err.message ?? 'Could not create room. Try again.');
      setCreating(false);
    }
  };

  return (
    <div style={s.screen}>
      <div style={s.header}>
        <button onClick={() => navigate('/')} style={s.backBtn}>←</button>
        <span style={s.headerTitle}>New Room</span>
        <div style={{ width: 40 }} />
      </div>

      <div style={s.content}>

        {/* Rounds */}
        <div style={s.optionBlock}>
          <div style={s.optionLabel}>Rounds</div>
          <div style={s.pillRow}>
            {[3, 5, 7, 10].map((r) => (
              <button
                key={r}
                style={r === rounds ? s.pillActive : s.pill}
                onClick={() => setRounds(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* How rounds work */}
        <div style={s.infoCard}>
          <div style={s.infoTitle}>How it works</div>
          <div style={s.infoRow}>⚡ &nbsp; First to tap the target number wins the round</div>
          <div style={s.infoRow}>🎯 &nbsp; Both players see the same board layout</div>
          <div style={s.infoRow}>🏆 &nbsp; Most rounds won takes the match</div>
          <div style={s.infoRow}>⏱ &nbsp; No timer — pure reaction speed</div>
        </div>

        {/* Summary */}
        <div style={s.summaryCard}>
          <SummaryRow label="Format"    value={`Best of ${rounds}`} />
          <SummaryRow label="Timer"     value="None — tap to win" />
          <SummaryRow label="Numbers"   value="50 per board" />
          <SummaryRow label="Players"   value="1v1" />
        </div>

        {error && <div style={s.errorMsg}>{error}</div>}

        <div style={{ flex: 1 }} />

        <button
          style={creating ? s.btnDisabled : s.btnPrimary}
          onClick={handleCreate}
          disabled={creating}
        >
          {creating ? 'Creating room…' : 'Create Room'}
        </button>

      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: '#8B98A5' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: '#E6EDF3' }}>{value}</span>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  screen:      { position: 'fixed', inset: 0, background: '#0B0F14', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' },
  header:      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '52px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' },
  backBtn:     { width: 40, height: 40, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'transparent', color: '#8B98A5', fontSize: 20, cursor: 'pointer' },
  headerTitle: { fontSize: 17, fontWeight: 600, color: '#E6EDF3' },
  content:     { flex: 1, display: 'flex', flexDirection: 'column', gap: 20, padding: '28px 20px 44px', overflowY: 'auto' },
  optionBlock: { display: 'flex', flexDirection: 'column', gap: 12 },
  optionLabel: { fontSize: 12, color: '#8B98A5', letterSpacing: '2px', textTransform: 'uppercase' },
  pillRow:     { display: 'flex', gap: 8 },
  pill:        { flex: 1, padding: '14px 0', borderRadius: 12, background: '#1A2230', border: '1px solid rgba(255,255,255,0.06)', color: '#8B98A5', fontSize: 16, fontWeight: 500, cursor: 'pointer', minHeight: 48 },
  pillActive:  { flex: 1, padding: '14px 0', borderRadius: 12, background: 'rgba(110,231,255,0.1)', border: '1px solid rgba(110,231,255,0.3)', color: '#6EE7FF', fontSize: 16, fontWeight: 600, cursor: 'pointer', minHeight: 48 },
  infoCard:    { background: '#1A2230', borderRadius: 16, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 10 },
  infoTitle:   { fontSize: 12, color: '#8B98A5', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 4 },
  infoRow:     { fontSize: 13, color: '#E6EDF3', lineHeight: 1.5 },
  summaryCard: { background: '#1A2230', borderRadius: 16, padding: '16px 18px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 12 },
  errorMsg:    { background: 'rgba(251,113,133,0.08)', border: '1px solid rgba(251,113,133,0.2)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#FB7185', textAlign: 'center' },
  btnPrimary:  { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(110,231,255,0.1)', border: '1px solid rgba(110,231,255,0.3)', color: '#6EE7FF', fontSize: 17, fontWeight: 600, cursor: 'pointer', minHeight: 56 },
  btnDisabled: { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: '#8B98A5', fontSize: 17, cursor: 'not-allowed', minHeight: 56 },
};
