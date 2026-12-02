import type { ClientToServerEvents, ServerToClientEvents } from '@app/shared';
import { io, type Socket } from 'socket.io-client';
import { BASE, getAccessToken } from './client';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(BASE, {
  autoConnect: false,
  // a function, so every (re)connect sends the current token, not the one from page load
  auth: (cb) => cb({ token: getAccessToken() }),
});
