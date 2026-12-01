import type { BoardInput, InvitationInput, Role } from '@app/shared';
import { api } from './client';

export interface Board {
  id: number;
  title: string;
  createdAt: string;
  role: Role;
}

export interface Member {
  id: number;
  email: string;
  name: string | null;
  role: Role;
}

export interface Invitation {
  url: string;
  role: Role;
  expiresAt: string;
}

export interface Card {
  id: number;
  title: string;
  position: string;
  dueDate: string | null;
}

export interface List {
  id: number;
  title: string;
  position: string;
  cards: Card[];
}

export interface BoardDetail extends Board {
  lists: List[];
}

export const boardsApi = {
  list: () => api<{ boards: Board[] }>('/boards').then((r) => r.boards),
  create: (input: BoardInput) =>
    api<{ board: Board }>('/boards', { method: 'POST', body: JSON.stringify(input) }).then(
      (r) => r.board,
    ),
  get: (id: number) => api<{ board: BoardDetail }>(`/boards/${id}`).then((r) => r.board),
  members: (id: number) =>
    api<{ members: Member[] }>(`/boards/${id}/members`).then((r) => r.members),
  invite: (id: number, input: InvitationInput) =>
    api<{ invitation: Invitation }>(`/boards/${id}/invitations`, {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.invitation),
  remove: (id: number) => api<void>(`/boards/${id}`, { method: 'DELETE' }),
  changeRole: (id: number, userId: number, role: Role) =>
    api<void>(`/boards/${id}/members/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  removeMember: (id: number, userId: number) =>
    api<void>(`/boards/${id}/members/${userId}`, { method: 'DELETE' }),
  acceptInvite: (token: string) =>
    api<{ boardId: number }>(`/invitations/${token}/accept`, { method: 'POST' }),
};
