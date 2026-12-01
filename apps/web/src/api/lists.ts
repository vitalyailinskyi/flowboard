import type { ListInput } from '@app/shared';
import type { List } from './boards';
import { api } from './client';

export const listsApi = {
  create: (boardId: number, input: ListInput) =>
    api<{ list: Omit<List, 'cards'> }>(`/boards/${boardId}/lists`, {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.list),
  update: (id: number, input: ListInput) =>
    api<void>(`/lists/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  remove: (id: number) => api<void>(`/lists/${id}`, { method: 'DELETE' }),
};
