import type { ClientToServerEvents, ServerToClientEvents } from '@app/shared';
import type { Request } from 'express';
import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { verifyAccessToken } from '../modules/auth/tokens';
import { db } from '../prisma/db';

interface SocketData {
  userId: number;
  name: string;
  boardId?: number;
}

let io: Server<ClientToServerEvents, ServerToClientEvents, object, SocketData> | null = null;

const roomOf = (boardId: number) => `board:${boardId}`;

// Who has the board open, built from the sockets in the room: no extra state to keep in sync
async function sendPresence(boardId: number) {
  if (!io) return;
  try {
    const sockets = await io.in(roomOf(boardId)).fetchSockets();
    // One user can have the board open in several tabs
    const users = new Map(
      sockets.map(({ data }) => [data.userId, { id: data.userId, name: data.name }]),
    );
    io.to(roomOf(boardId)).emit('presence', { boardId, users: [...users.values()] });
  } catch {
    // presence is a nice-to-have: never crash the server over it
  }
}

export function initRealtime(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: process.env['WEB_ORIGIN'], credentials: true },
  });

  // Runs once per connection, like requireAuth for HTTP
  io.use(async (socket, next) => {
    try {
      const userId = await verifyAccessToken(String(socket.handshake.auth['token']));
      const user = await db.orm.public.User.where({ id: userId }).select('name', 'email').first();
      if (!user) return next(new Error('Unauthorized'));
      socket.data.userId = userId;
      socket.data.name = user.name ?? user.email;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    async function leaveBoard() {
      const { boardId } = socket.data;
      if (boardId === undefined) return;
      socket.data.boardId = undefined;
      await socket.leave(roomOf(boardId));
      await sendPresence(boardId);
    }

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
        // One tab shows one board: leave the previous one first
        if (socket.data.boardId !== boardId) await leaveBoard();
        await socket.join(roomOf(boardId));
        socket.data.boardId = boardId;
        ack(true);
        await sendPresence(boardId);
      } catch {
        ack(false);
      }
    });

    socket.on('board:leave', leaveBoard);

    // The socket has already left its rooms here, so the new list no longer includes it
    socket.on('disconnect', () => {
      if (socket.data.boardId !== undefined) void sendPresence(socket.data.boardId);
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
