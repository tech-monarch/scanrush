import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { useRoom } from '../hooks/useRoom';
import { getRoomByCode } from '../services/roomService';
import { getPlayerIdentity } from '../services/playerService';

export function LobbyPage() {
  const { code }   = useParams<{ code: string }>();
  const navigate   = useNavigate();
  const store      = useGameStore();

  // Bootstrap identity into store once
  useEffect(() => {
    if (!store.myId) {
      const { id, name } = getPlayerIdentity();
      store.setIdentity(id, name);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const roomId = store.room?.id ?? '';
  const {
    phase, me, opponent,
    signalReady, triggerGameStart, leave,
  } = useRoom(roomId);

  const [copied, setCopied]   = useState(false);
  const [myReady, setMyReady] = useState(false);
  const oppReady              = store.opponent?.isReady ?? false;
  const bothReady             = myReady && oppReady;
  const isHost                = store.me?.isHost ?? false;

  // Load room from DB when page mounts (handles both host arriving and guest navigating here)
  useEffect(() => {
    if (!code || store.room) return;
    getRoomByCode(code).then((room) => {
      if (!room) { navigate('/'); return; }
      store.setRoom(room);

      const identity = getPlayerIdentity();
      const iAmHost  = room.host_id === identity.id;

      store.setMe({
        id:       identity.id,
        name:     identity.name,
        score:    iAmHost ? room.host_score : room.guest_score,
        isHost:   iAmHost,
        isReady:  false,
        isOnline: true,
      });

      // If opponent already in room when we load
      if (room.guest_id && room.guest_id !== identity.id) {
        store.setOpponent({
          id:       room.guest_id,
          name:     room.guest_name ?? 'Opponent',
          score:    room.guest_score,
          isHost:   false,
          isReady:  false,
          isOnline: true,
        });
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Navigate to game when host fires countdown / playing
  useEffect(() => {
    if (phase === 'countdown' || phase === 'playing') {
      navigate('/game');
    }
  }, [phase, navigate]);

  // Auto-start once both ready and this client is host
  useEffect(() => {
    if (bothReady && isHost) {
      triggerGameStart();
    }
  }, [bothReady, isHost, triggerGameStart]);

  const handleReady = useCallback(() => {
    setMyReady(true);
    signalReady();
  }, [signalReady]);

  const copyCode = () => {
    navigator.clipboard.writeText(code ?? '').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div style={s.screen}>
      <div style={s.header}>
        <button onClick={leave} style={s.backBtn}>✕</button>
        <span style={s.headerTitle}>Lobby</span>
        <div style={{ width: 40 }} />
      </div>

      <div style={s.content}>

        {/* Room code */}
        <div style={s.codeCard}>
          <div style={s.codeLabel}>Room Code</div>
          <div style={s.codeRow}>
            <div style={s.codeText}>{code}</div>
            <button onClick={copyCode} style={s.copyBtn}>
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <div style={s.codeHint}>Share this code with your opponent</div>
        </div>

        {/* Players */}
        <div style={s.playersCard}>
          <div style={s.sectionLabel}>Players</div>

          <PlayerRow
            name={me?.name ?? 'You'}
            isReady={myReady}
            isHost={isHost}
            color="#6EE7FF"
            initial={(me?.name ?? 'Y')[0].toUpperCase()}
          />

          <div style={s.divider} />

          <PlayerRow
            name={opponent?.name ?? 'Waiting for opponent…'}
            isReady={oppReady}
            isHost={false}
            color="#A78BFA"
            initial={opponent ? opponent.name[0].toUpperCase() : '?'}
            isWaiting={!opponent}
            isOnline={opponent?.isOnline}
          />
        </div>

        {/* Settings summary */}
        {store.room && (
          <div style={s.settingsCard}>
            <SettingRow label="Rounds"       value={String(store.room.total_rounds)} />
            <SettingRow label="Mode"         value="1v1 · No timer" />
            <SettingRow label="Board"        value="50 numbers · identical for both" />
          </div>
        )}

        {bothReady && (
          <div style={s.startingBanner}>🚀 &nbsp; Starting game…</div>
        )}

        <div style={{ flex: 1 }} />

        {/* Ready button — disabled until real opponent joins */}
        <button
          style={
            myReady        ? s.btnReady    :
            opponent       ? s.btnPrimary  :
                             s.btnDisabled
          }
          onClick={!myReady && !!opponent ? handleReady : undefined}
          disabled={myReady || !opponent}
        >
          {myReady
            ? "✓  You're Ready!"
            : opponent
              ? 'Tap when ready'
              : 'Waiting for opponent to join…'}
        </button>

      </div>
    </div>
  );
}

function PlayerRow({
  name, isReady, isHost, color, initial, isWaiting = false, isOnline = true,
}: {
  name: string; isReady: boolean; isHost: boolean;
  color: string; initial: string; isWaiting?: boolean; isOnline?: boolean;
}) {
  return (
    <div style={s.playerRow}>
      <div style={isWaiting
        ? s.avatarWaiting
        : { ...s.avatar, background: `${color}18`, border: `1px solid ${color}44`, color }
      }>
        {initial}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ ...s.playerName, color: isWaiting ? '#8B98A5' : '#E6EDF3' }}>
          {name}
        </div>
        {!isWaiting && (
          <div style={{ ...s.playerStatus, color: isReady ? '#4ADE80' : isOnline ? '#8B98A5' : '#FB7185' }}>
            {isReady ? '✓ Ready' : isOnline ? 'Connected' : 'Disconnected'}
          </div>
        )}
      </div>
      {isHost && (
        <span style={{ ...s.badge, color, background: `${color}18`, border: `1px solid ${color}30` }}>
          Host
        </span>
      )}
    </div>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: '#8B98A5' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: '#E6EDF3' }}>{value}</span>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  screen:        { position: 'fixed', inset: 0, background: '#0B0F14', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' },
  header:        { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '52px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' },
  backBtn:       { width: 40, height: 40, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', background: 'transparent', color: '#8B98A5', fontSize: 18, cursor: 'pointer' },
  headerTitle:   { fontSize: 17, fontWeight: 600, color: '#E6EDF3' },
  content:       { flex: 1, display: 'flex', flexDirection: 'column', gap: 16, padding: '24px 20px 44px', overflowY: 'auto' },
  codeCard:      { background: '#1A2230', borderRadius: 16, padding: '18px 20px', border: '1px solid rgba(110,231,255,0.14)' },
  codeLabel:     { fontSize: 11, color: '#8B98A5', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 8 },
  codeRow:       { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  codeText:      { fontFamily: "'Bebas Neue', monospace", fontSize: 44, letterSpacing: '8px', color: '#6EE7FF', filter: 'drop-shadow(0 0 16px rgba(110,231,255,0.35))' },
  copyBtn:       { padding: '10px 18px', borderRadius: 10, border: '1px solid rgba(110,231,255,0.2)', background: 'rgba(110,231,255,0.08)', color: '#6EE7FF', fontSize: 13, fontWeight: 500, cursor: 'pointer' },
  codeHint:      { fontSize: 12, color: 'rgba(139,152,165,0.45)', marginTop: 8 },
  playersCard:   { background: '#1A2230', borderRadius: 16, padding: '16px 20px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 16 },
  sectionLabel:  { fontSize: 11, color: '#8B98A5', letterSpacing: '2px', textTransform: 'uppercase' },
  playerRow:     { display: 'flex', alignItems: 'center', gap: 14 },
  avatar:        { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, flexShrink: 0 },
  avatarWaiting: { width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', border: '1px dashed rgba(255,255,255,0.12)', color: '#8B98A5', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  playerName:    { fontSize: 15, fontWeight: 600 },
  playerStatus:  { fontSize: 12, marginTop: 2 },
  badge:         { fontSize: 10, letterSpacing: '1.5px', textTransform: 'uppercase', padding: '4px 10px', borderRadius: 99, fontWeight: 600 },
  divider:       { height: 1, background: 'rgba(255,255,255,0.05)' },
  settingsCard:  { background: '#1A2230', borderRadius: 16, padding: '14px 18px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 12 },
  startingBanner:{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: 12, padding: '14px 20px', fontSize: 15, fontWeight: 600, color: '#4ADE80', textAlign: 'center' },
  btnPrimary:    { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(110,231,255,0.08)', border: '1px solid rgba(110,231,255,0.25)', color: '#6EE7FF', fontSize: 17, fontWeight: 600, cursor: 'pointer', minHeight: 56 },
  btnReady:      { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.3)', color: '#4ADE80', fontSize: 17, fontWeight: 600, cursor: 'pointer', minHeight: 56 },
  btnDisabled:   { width: '100%', padding: '18px 0', borderRadius: 16, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', color: '#8B98A5', fontSize: 17, cursor: 'not-allowed', minHeight: 56 },
};
