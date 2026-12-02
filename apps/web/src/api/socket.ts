import type { ClientToServerEvents, ServerToClientEvents } from '@app/shared';
import { io, type Socket } from 'socket.io-client';
import { BASE, getAccessToken, refreshAccessToken, setSocketId } from './client';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(BASE, {
  autoConnect: false,
  // a function, so every (re)connect sends the current token, not the one from page load
  auth: (cb) => cb({ token: getAccessToken() }),
});

// The API reads it from X-Socket-Id to skip the author when broadcasting
socket.on('connect', () => setSocketId(socket.id));
socket.on('disconnect', () => setSocketId(undefined));

// The server rejected the handshake (expired token): socket.io won't retry by itself
socket.on('connect_error', async () => {
  if (socket.active) return; // a network problem: socket.io keeps retrying on its own
  if (await refreshAccessToken(getAccessToken())) socket.connect();
});
