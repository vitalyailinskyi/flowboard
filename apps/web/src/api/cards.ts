import type { CardInput, CardMoveInput, CardUpdateInput } from '@app/shared';
import type { Card } from './boards';
import { api } from './client';

export interface CardDetail extends Card {
  listId: number;
  description: string | null;
}

export const cardsApi = {
  create: (listId: number, input: CardInput) =>
    api<{ card: Card }>(`/lists/${listId}/cards`, {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.card),
  get: (id: number) => api<{ card: CardDetail }>(`/cards/${id}`).then((r) => r.card),
  update: (id: number, input: CardUpdateInput) =>
    api<{ card: CardDetail }>(`/cards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }).then((r) => r.card),
  remove: (id: number) => api<void>(`/cards/${id}`, { method: 'DELETE' }),
  move: (id: number, input: CardMoveInput) =>
    api<{ card: CardDetail }>(`/cards/${id}/move`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }).then((r) => r.card),
};
