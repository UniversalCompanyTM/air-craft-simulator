import { useEffect, useState } from 'react';
import { useAirspace, type Controls, type PeerState } from '../lib/airspace';

interface Props {
  uid: string;
  aircraftId: string;
  role: 'pilot' | 'co-pilot';
  localState: (() => Omit<PeerState, 'ownerUid'> | null) | null;
  localControls?: Controls;
  onPeers?: (peers: PeerState[]) => void;
}

/**
 * WorldView — the "join the whole world on the same map" panel.
 * Shows every aircraft currently flying in the shared airspace, the roster,
 * live chat, and when acting as co-pilot, controls to steer the shared plane.
 */
export function WorldView({ uid, aircraftId, role, localState, localControls, onPeers }: Props) {
  const [roomId] = useState('world');
  const [chatText, setChatText] = useState('');
  const air = useAirspace(roomId, uid, aircraftId, role);

  // Broadcast local state at ~5 Hz (driven by the parent via localState getter).
  useEffect(() => {
    const id = setInterval(() => {
      const s = localState?.();
      if (s) air.sendState(s);
    }, 200);
    return () => clearInterval(id);
  }, [localState, air.sendState]);

  const peers = Object.values(air.peers);
  const peerSignature = peers.map((p) => `${p.aircraftId}:${p.position.x.toFixed(1)}:${p.position.y.toFixed(1)}:${p.position.z.toFixed(1)}`).join('|');

  useEffect(() => {
    onPeers?.(Object.values(air.peers));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peerSignature, onPeers]);

  return (
    <section className="world-view">
      <div className="world-header">
        <h2>Shared World</h2>
        <span className={air.connected ? 'world-status online' : 'world-status offline'}>
          {air.connected ? `● ${air.roster.length} online` : '○ connecting…'}
        </span>
      </div>

      <div className="world-map">
        <canvas width={360} height={260} ref={(canvas) => {
          if (!canvas) return;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.fillStyle = '#0a1326';
          ctx.fillRect(0, 0, 360, 260);
          // grid
          ctx.strokeStyle = 'rgba(56,213,255,0.12)';
          for (let x = 0; x <= 360; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 260); ctx.stroke(); }
          for (let y = 0; y <= 260; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(360, y); ctx.stroke(); }
          // aircraft
          for (const p of peers) {
            const px = ((p.position.x % 1000) + 1000) % 1000 / 1000 * 340 + 10;
            const py = 260 - (((p.position.z % 1000) + 1000) % 1000 / 1000 * 240 + 10);
            ctx.fillStyle = p.aircraftId === aircraftId ? '#ffc857' : '#4be07c';
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e6ecff';
            ctx.font = '10px sans-serif';
            ctx.fillText(p.ownerUid.slice(0, 8), px + 8, py + 3);
          }
        }} />
        <p className="world-map-caption">{peers.length} aircraft in shared airspace</p>
      </div>

      <div className="world-roster">
        <h3>In this world</h3>
        {air.roster.length === 0 && <p className="muted">You are the first here.</p>}
        {air.roster.map((m, i) => (
          <div key={`${m.uid}-${i}`} className="roster-row">
            <span className="roster-role">{m.role === 'pilot' ? '✈' : '🎛'}</span>
            <span>{m.uid.slice(0, 12)}</span>
            <span className="muted">{m.aircraftId}</span>
          </div>
        ))}
      </div>

      <div className="world-chat">
        <h3>ATC / World chat</h3>
        <div className="chat-log">
          {air.chat.map((m, i) => (
            <div key={i}><b>{m.uid.slice(0, 8)}:</b> {m.message}</div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (chatText.trim()) { air.sendChat(chatText); setChatText(''); } }}>
          <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Message the world…" />
          <button type="submit">Send</button>
        </form>
      </div>

      {role === 'co-pilot' && localControls && (
        <div className="world-copilot">
          <h3>Co-pilot controls</h3>
          <p className="muted">Steer the shared plane — inputs go to the pilot's flight model.</p>
          <label>Throttle <input type="range" min={0} max={1} step={0.01} value={localControls.throttle} onChange={(e) => air.sendCoPilotControls({ ...localControls, throttle: Number(e.target.value) })} /></label>
          <button onMouseDown={() => air.sendCoPilotControls({ ...localControls, elevator: 0.6 })} onMouseUp={() => air.sendCoPilotControls({ ...localControls, elevator: 0 })}>Pitch Up</button>
          <button onMouseDown={() => air.sendCoPilotControls({ ...localControls, aileron: 0.6 })} onMouseUp={() => air.sendCoPilotControls({ ...localControls, aileron: 0 })}>Roll Right</button>
        </div>
      )}
    </section>
  );
}
