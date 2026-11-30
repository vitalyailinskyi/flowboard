import type { BoardInput, Role } from '@app/shared';
import { api } from './client';

export interface Board {
  id: number;
  title: string;
  createdAt: string;
  role: Role;
}

export const boardsApi = {
  list: () => api<{ boards: Board[] }>('/boards').then((r) => r.boards),
  create: (input: BoardInput) =>
    api<{ board: Board }>('/boards', { method: 'POST', body: JSON.stringify(input) }).then(
      (r) => r.board,
    ),
};
