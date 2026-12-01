import type { CardInput } from '@app/shared';
import type { Card } from './boards';
import { api } from './client';

export const cardsApi = {
  create: (listId: number, input: CardInput) =>
    api<{ card: Card }>(`/lists/${listId}/cards`, {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.card),
};
