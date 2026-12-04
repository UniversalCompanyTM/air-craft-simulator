/**
 * Multiplayer airspace rooms — a Socket.io namespace for shared virtual
 * airspaces and co-piloting sessions.
 *
 * A "room" is an airspace. Clients join with their session + aircraft id,
 * broadcast telemetry snapshots at ~5 Hz, and are informed of join/leave.
 * For co-piloting, two clients can share a cockpit session.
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
});

const StateSchema = z.object({
  sessionId: z.string(),
  aircraftId: z.string(),
  position: z.object({ x: z.number(), y: z.number(), z: z.number() }),
  attitude: z.object({ x: z.number(), y: z.number(), z: z.number(), w: z.number() }).optional(),
  velocityBody: z.object({ x: z.number(), y: z.number(), z: z.number() }),
});

export function registerAirspaceNio(io: Server) {
  const airspace = io.of('/airspace');

  // Track which sockets are in which rooms.
  const occupants = new Map<string, Set<string>>();

  airspace.on('connection', (socket: Socket) => {
    socket.on('join-room', ({ roomId, uid, aircraftId }: { roomId: string; uid: string; aircraftId: string }) => {
      socket.join(roomId);
      if (!occupants.has(roomId)) occupants.set(roomId, new Set());
      occupants.get(roomId)!.add(`${uid}:${aircraftId}`);
      socket.data.uid = uid;
      socket.data.aircraftId = aircraftId;
      socket.data.roomId = roomId;
      socket.to(roomId).emit('member-joined', { uid, aircraftId });
    });

    socket.on('state', (payload: unknown) => {
      const parsed = StateSchema.safeParse(payload);
      if (!parsed.success) return;
      socket.to(socket.data.roomId as string).emit('state', parsed.data);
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
        occupants.get(roomId)?.delete(`${uid}:${aircraftId}`);
        socket.to(roomId).emit('member-left', { uid, aircraftId });
      }
    });
  });

  return {
    getRoomOccupancy: (roomId: string) => occupants.get(roomId)?.size ?? 0,
  };
}
