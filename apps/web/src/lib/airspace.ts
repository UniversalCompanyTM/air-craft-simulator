/**
 * useAirspace — client hook for the shared world / co-piloting.
 *
 * Connects to the /airspace Socket.io namespace. Exposes:
 *   - roster: everyone in the room (pilots + co-pilots)
 *   - peers: last known state of other aircraft for rendering
 *   - sendState: broadcast local telemetry at ~5 Hz
 *   - sendCoPilotControls: when acting as co-pilot, forward controls to the pilot
 *   - onCoPilotControls: when acting as pilot, receive co-pilot inputs
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

const SERVER = (import.meta.env.VITE_SERVER_URL as string) ?? 'http://localhost:8787';

export interface Member {
  uid: string;
  aircraftId: string;
  role: 'pilot' | 'co-pilot';
}

export interface PeerState {
  sessionId: string;
  aircraftId: string;
  ownerUid: string;
  position: { x: number; y: number; z: number };
  attitude: { x: number; y: number; z: number; w: number };
  velocityBody: { x: number; y: number; z: number };
  trueAirspeed?: number;
  altitudeMSL?: number;
}

export interface Controls {
  throttle: number;
  elevator: number;
  aileron: number;
  rudder: number;
  flaps: number;
  gear: number;
  speedBrake?: number;
}

export interface AirspaceState {
  connected: boolean;
  roster: Member[];
  peers: Record<string, PeerState>;
  chat: Array<{ uid: string; message: string; t: number }>;
}

export function useAirspace(roomId: string, uid: string, aircraftId: string, role: 'pilot' | 'co-pilot') {
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<AirspaceState>({
    connected: false,
    roster: [],
    peers: {},
    chat: [],
  });
  const coPilotHandler = useRef<(c: Controls) => void>(() => {});

  useEffect(() => {
    const socket = io(`${SERVER}/airspace`, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setState((s) => ({ ...s, connected: true }));
      socket.emit('join-room', { roomId, uid, aircraftId, role });
    });
    socket.on('disconnect', () => setState((s) => ({ ...s, connected: false })));

    socket.on('roster', ({ members, worldState }: { members: Member[]; worldState: PeerState[] }) => {
      const peers: Record<string, PeerState> = {};
      for (const p of worldState) peers[p.aircraftId] = p;
      setState((s) => ({ ...s, roster: members, peers }));
    });
    socket.on('member-joined', (m: Member) =>
      setState((s) => ({ ...s, roster: [...s.roster.filter((x) => x.uid !== m.uid), m] })),
    );
    socket.on('member-left', (m: { uid: string }) =>
      setState((s) => ({ ...s, roster: s.roster.filter((x) => x.uid !== m.uid) })),
    );
    socket.on('state', (p: PeerState) =>
      setState((s) => ({ ...s, peers: { ...s.peers, [p.aircraftId]: p } })),
    );
    socket.on('co-pilot-controls', (c: Controls) => coPilotHandler.current(c));
    socket.on('chat', (m: { uid: string; message: string; t: number }) =>
      setState((s) => ({ ...s, chat: [...s.chat.slice(-30), m] })),
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, uid, aircraftId, role]);

  const sendState = useCallback((p: Omit<PeerState, 'ownerUid'>) => {
    socketRef.current?.emit('state', { ...p, ownerUid: uid });
  }, [uid]);

  const sendCoPilotControls = useCallback((c: Controls) => {
    socketRef.current?.emit('co-pilot-controls', c);
  }, []);

  const sendChat = useCallback((m: string) => {
    socketRef.current?.emit('chat', m);
  }, []);

  /** Register a handler for incoming co-pilot controls (pilot side only). */
  const onCoPilotControls = useCallback((fn: (c: Controls) => void) => {
    coPilotHandler.current = fn;
  }, []);

  return { ...state, sendState, sendCoPilotControls, sendChat, onCoPilotControls };
}
