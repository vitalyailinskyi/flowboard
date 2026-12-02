import type { ClientToServerEvents, ServerToClientEvents } from '@app/shared';
import type { Request } from 'express';
import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { verifyAccessToken } from '../modules/auth/tokens';
import { db } from '../prisma/db';

interface SocketData {
  userId: number;
}

let io: Server<ClientToServerEvents, ServerToClientEvents, object, SocketData> | null = null;

const roomOf = (boardId: number) => `board:${boardId}`;

export function initRealtime(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: process.env['WEB_ORIGIN'], credentials: true },
  });

  // Runs once per connection, like requireAuth for HTTP
  io.use(async (socket, next) => {
    try {
      socket.data.userId = await verifyAccessToken(String(socket.handshake.auth['token']));
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('board:join', async (boardId, ack) => {
      if (typeof ack !== 'function') return;
      // Client data is untrusted: where({ boardId: undefined }) would match any board
      if (!Number.isInteger(boardId)) return ack(false);
      try {
        const member = await db.orm.public.BoardMember.where({
          boardId,
          userId: socket.data.userId,
        })
          .select('id')
          .first();
        if (!member) return ack(false);
        await socket.join(roomOf(boardId));
        ack(true);
      } catch {
        ack(false);
      }
    });

    socket.on('board:leave', async (boardId) => {
      await socket.leave(roomOf(boardId));
    });
  });
}

// Sends an event to everyone on the request's board except the author
export function broadcast<E extends keyof ServerToClientEvents>(
  req: Request,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
) {
  if (!io || req.boardId === undefined) return;
  const room = io.to(roomOf(req.boardId));
  const authorSocketId = req.get('x-socket-id');
  (authorSocketId ? room.except(authorSocketId) : room).emit(event, ...args);
}
