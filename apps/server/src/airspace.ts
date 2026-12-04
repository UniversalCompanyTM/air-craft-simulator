/**
 * Multiplayer airspace rooms — Socket.io namespace for a shared world and
 * co-piloting sessions.
 *
 * Every client joins a "room" (= an airspace / the whole world). Pilots
 * broadcast ~5 Hz state snapshots so every nearby aircraft is visible to all.
 * A second client can join the SAME aircraftId as a CO-PILOT: their control
 * inputs are forwarded to the pilot, and they receive state snapshots back.
 */

import { type Server, type Socket } from 'socket.io';
import { z } from 'zod';

const ControlsSchema = z.object({
  throttle: z.number().min(0).max(1),
  elevator: z.number().min(-1).max(1),
  aileron: z.number().min(-1).max(1),
  rudder: z.number().min(-1).max(1),
  flaps: z.number().min(0).max(1),
  gear: z.number().min(0).max(1),
  speedBrake: z.number().min(0).max(1).optional(),
});

const StateSchema = z.object({
  sessionId: z.string(),
  aircraftId: z.string(),
  ownerUid: z.string(),
  position: z.object({ x: z.number(), y: z.number(), z: z.number() }),
  attitude: z.object({ x: z.number(), y: z.number(), z: z.number(), w: z.number() }),
  velocityBody: z.object({ x: z.number(), y: z.number(), z: z.number() }),
  trueAirspeed: z.number().optional(),
  altitudeMSL: z.number().optional(),
});

export interface AirspaceApi {
  getRoomOccupancy: (roomId: string) => number;
  getMembers: (roomId: string) => Array<{ uid: string; aircraftId: string; role: 'pilot' | 'co-pilot' }>;
}

export function registerAirspaceNio(io: Server): AirspaceApi {
  const airspace = io.of('/airspace');

  const occupants = new Map<string, Map<string, { uid: string; aircraftId: string; role: 'pilot' | 'co-pilot' }>>();
  // Last known state per (roomId:aircraftId) so late joiners sync instantly.
  const lastState = new Map<string, z.infer<typeof StateSchema>>();

  airspace.on('connection', (socket: Socket) => {
    socket.on(
      'join-room',
      (payload: { roomId: string; uid: string; aircraftId: string; role?: 'pilot' | 'co-pilot' }) => {
        const { roomId, uid, aircraftId } = payload;
        const role = payload.role === 'co-pilot' ? 'co-pilot' : 'pilot';
        socket.join(roomId);

        if (!occupants.has(roomId)) occupants.set(roomId, new Map());
        const key = `${uid}:${aircraftId}`;
        occupants.get(roomId)!.set(socket.id, { uid, aircraftId, role });

        socket.data.uid = uid;
        socket.data.aircraftId = aircraftId;
        socket.data.roomId = roomId;
        socket.data.role = role;

        // Give the joiner the full roster and the latest world state.
        socket.emit('roster', {
          members: [...occupants.get(roomId)!.values()],
          worldState: [...lastState.entries()]
            .filter(([k]) => k.startsWith(`${roomId}:`))
            .map(([, v]) => v),
        });
        socket.to(roomId).emit('member-joined', { uid, aircraftId, role });

        // If this joiner is the same aircraft as a pilot, notify them a co-pilot connected.
        if (role === 'co-pilot') {
          socket.to(roomId).emit('co-pilot-connected', { uid, aircraftId });
        }
      },
    );

    socket.on('state', (payload: unknown) => {
      const parsed = StateSchema.safeParse(payload);
      if (!parsed.success) return;
      const roomId = socket.data.roomId as string;
      lastState.set(`${roomId}:${parsed.data.aircraftId}`, parsed.data);
      // Broadcast to everyone else in the shared world.
      socket.to(roomId).emit('state', parsed.data);
    });

    // Co-pilot controls forwarded to the pilot of the same aircraft.
    socket.on('co-pilot-controls', (payload: unknown) => {
      const parsed = ControlsSchema.safeParse(payload);
      if (!parsed.success) return;
      const roomId = socket.data.roomId as string;
      const aircraftId = socket.data.aircraftId as string;
      // Send only to sockets in this room that are the pilot of that aircraft.
      for (const [sid, info] of occupants.get(roomId) ?? []) {
        if (info.aircraftId === aircraftId && info.role === 'pilot') {
          socket.to(sid).emit('co-pilot-controls', parsed.data);
        }
      }
    });

    socket.on('chat', (msg: string) => {
      socket.to(socket.data.roomId as string).emit('chat', {
        uid: socket.data.uid,
        message: String(msg).slice(0, 500),
        t: Date.now(),
      });
    });

    socket.on('disconnect', () => {
      const roomId = socket.data.roomId as string | undefined;
      const uid = socket.data.uid as string | undefined;
      const aircraftId = socket.data.aircraftId as string | undefined;
      if (roomId && uid && aircraftId) {
        occupants.get(roomId)?.delete(socket.id);
        socket.to(roomId).emit('member-left', { uid, aircraftId });
      }
    });
  });

  return {
    getRoomOccupancy: (roomId: string) => occupants.get(roomId)?.size ?? 0,
    getMembers: (roomId: string) =>
      occupants.has(roomId) ? [...occupants.get(roomId)!.values()] : [],
  };
}
