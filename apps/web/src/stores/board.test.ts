import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type BoardDetail, boardsApi } from '../api/boards';
import { cardsApi } from '../api/cards';
import { useBoardStore } from './board';

// Replace the real HTTP layer: the store is tested on its own
vi.mock('../api/cards');
vi.mock('../api/boards');

function makeBoard(): BoardDetail {
  return {
    id: 1,
    title: 'Board',
    createdAt: '2026-12-01T00:00:00Z',
    role: 'MEMBER',
    lists: [
      {
        id: 10,
        title: 'Todo',
        position: 'a0',
        cards: [
          { id: 100, title: 'A', position: 'a0', dueDate: null },
          { id: 101, title: 'B', position: 'a1', dueDate: null },
        ],
      },
      { id: 20, title: 'Done', position: 'a1', cards: [] },
    ],
  };
}

const titles = (cards: { title: string }[]) => cards.map((card) => card.title);

let store: ReturnType<typeof useBoardStore>;

beforeEach(() => {
  // A fresh Pinia for every test, like a page reload
  setActivePinia(createPinia());
  store = useBoardStore();
  store.board = makeBoard();
  vi.clearAllMocks();
});

describe('socket events', () => {
  it('inserts a created card by its position', () => {
    store.applyCardCreated({
      listId: 10,
      card: { id: 102, title: 'Between', position: 'a0V', dueDate: null },
    });

    expect(titles(store.board!.lists[0]!.cards)).toEqual(['A', 'Between', 'B']);
  });

  it('ignores a card that is already on the board', () => {
    store.applyCardCreated({
      listId: 10,
      card: { id: 100, title: 'A', position: 'a0', dueDate: null },
    });

    expect(store.board!.lists[0]!.cards).toHaveLength(2);
  });

  it('moves a card to another list', () => {
    store.applyCardMoved({ cardId: 100, listId: 20, position: 'a0' });

    expect(titles(store.board!.lists[0]!.cards)).toEqual(['B']);
    expect(titles(store.board!.lists[1]!.cards)).toEqual(['A']);
  });

  it('removes a deleted list', () => {
    store.applyListDeleted({ listId: 10 });

    expect(store.board!.lists.map((list) => list.id)).toEqual([20]);
  });
});

describe('moveCard', () => {
  it('moves the card right away and sends the new position', async () => {
    vi.mocked(cardsApi.move).mockResolvedValue({} as never);

    await store.moveCard(100, 20, 0);

    expect(titles(store.board!.lists[1]!.cards)).toEqual(['A']);
    expect(cardsApi.move).toHaveBeenCalledWith(100, { listId: 20, position: 'a0' });
  });

  it('reloads the board when the server refuses the move', async () => {
    vi.mocked(cardsApi.move).mockRejectedValue(new Error('Server error'));
    vi.mocked(boardsApi.get).mockResolvedValue(makeBoard());

    await expect(store.moveCard(100, 20, 0)).rejects.toThrow('Server error');

    expect(boardsApi.get).toHaveBeenCalledWith(1);
    expect(titles(store.board!.lists[0]!.cards)).toEqual(['A', 'B']);
  });
});
