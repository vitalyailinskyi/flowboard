import {
  type CardInput,
  type CardUpdateInput,
  type ListInput,
  type ServerToClientEvents,
  byPosition,
  hasRole,
} from '@app/shared';
import { generateKeyBetween } from 'fractional-indexing';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { type BoardDetail, boardsApi } from '../api/boards';
import { cardsApi } from '../api/cards';
import { ApiError } from '../api/client';
import { listsApi } from '../api/lists';

type EventData<E extends keyof ServerToClientEvents> = Parameters<ServerToClientEvents[E]>[0];

export const useBoardStore = defineStore('board', () => {
  const board = ref<BoardDetail | null>(null);
  const notFound = ref(false);
  const canEdit = computed(() => board.value !== null && hasRole(board.value.role, 'MEMBER'));
  const findList = (listId: number) => board.value?.lists.find((list) => list.id === listId);

  function findCard(cardId: number) {
    for (const list of board.value?.lists ?? []) {
      const card = list.cards.find((item) => item.id === cardId);
      if (card) return { list, card };
    }
  }

  // Puts the item at the index and gives it a key between its new neighbours
  function insertAt<T extends { position: string }>(items: T[], item: T, index: number) {
    const before = items[index - 1]?.position ?? null;
    const after = items[index]?.position ?? null;
    item.position = generateKeyBetween(before, after);
    items.splice(index, 0, item);
  }

  // The item already has its position from the server: put it where the order says
  function insertSorted<T extends { id: number; position: string }>(items: T[], item: T) {
    const index = items.findIndex((other) => byPosition(item, other) < 0);
    items.splice(index === -1 ? items.length : index, 0, item);
  }

  async function fetchBoard(id: number) {
    notFound.value = false;
    if (board.value?.id !== id) board.value = null;
    try {
      board.value = await boardsApi.get(id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) notFound.value = true;
      else throw e;
    }
  }

  async function addList(input: ListInput) {
    if (!board.value) return;
    const list = await listsApi.create(board.value.id, input);
    board.value.lists.push({ ...list, cards: [] });
  }

  async function addCard(listId: number, input: CardInput) {
    const card = await cardsApi.create(listId, input);
    findList(listId)?.cards.push(card);
  }

  async function renameList(listId: number, input: ListInput) {
    const list = findList(listId);
    if (!list) return;
    const previous = list.title;
    list.title = input.title;
    try {
      await listsApi.update(listId, input);
    } catch (e) {
      list.title = previous;
      throw e;
    }
  }

  async function removeList(listId: number) {
    if (!board.value) return;
    await listsApi.remove(listId);
    board.value.lists = board.value.lists.filter((list) => list.id !== listId);
  }

  async function updateCard(cardId: number, input: CardUpdateInput) {
    const updated = await cardsApi.update(cardId, input);
    const found = findCard(cardId);
    if (found) {
      found.card.title = updated.title;
      found.card.dueDate = updated.dueDate;
    }
  }

  async function removeCard(cardId: number) {
    await cardsApi.remove(cardId);
    const found = findCard(cardId);
    if (found) found.list.cards = found.list.cards.filter((item) => item.id !== cardId);
  }

  async function moveCard(cardId: number, toListId: number, toIndex: number) {
    const found = findCard(cardId);
    const target = findList(toListId);
    if (!board.value || !found || !target) return;
    const boardId = board.value.id;
    const { list, card } = found;

    list.cards.splice(list.cards.indexOf(card), 1);
    insertAt(target.cards, card, toIndex);

    try {
      await cardsApi.move(cardId, { listId: toListId, position: card.position });
    } catch (e) {
      // the server is the source of truth: reload instead of undoing by hand
      await fetchBoard(boardId);
      throw e;
    }
  }

  async function moveList(listId: number, toIndex: number) {
    const list = findList(listId);
    if (!board.value || !list) return;
    const boardId = board.value.id;
    const { lists } = board.value;

    lists.splice(lists.indexOf(list), 1);
    insertAt(lists, list, toIndex);

    try {
      await listsApi.move(listId, { position: list.position });
    } catch (e) {
      await fetchBoard(boardId);
      throw e;
    }
  }

  // Changes made by other members, received over the socket: local state only, no requests
  function applyCardCreated({ listId, card }: EventData<'card:created'>) {
    const list = findList(listId);
    if (!list || findCard(card.id)) return;
    const { id, title, position, dueDate } = card;
    insertSorted(list.cards, { id, title, position, dueDate });
  }

  function applyCardUpdated({ card }: EventData<'card:updated'>) {
    const found = findCard(card.id);
    if (!found) return;
    found.card.title = card.title;
    found.card.dueDate = card.dueDate;
  }

  function applyCardMoved({ cardId, listId, position }: EventData<'card:moved'>) {
    const found = findCard(cardId);
    const target = findList(listId);
    if (!found || !target) return;
    found.list.cards.splice(found.list.cards.indexOf(found.card), 1);
    found.card.position = position;
    insertSorted(target.cards, found.card);
  }

  function applyCardDeleted({ cardId }: EventData<'card:deleted'>) {
    const found = findCard(cardId);
    if (found) found.list.cards = found.list.cards.filter((item) => item.id !== cardId);
  }

  function applyListCreated({ list }: EventData<'list:created'>) {
    if (!board.value || findList(list.id)) return;
    const { id, title, position } = list;
    insertSorted(board.value.lists, { id, title, position, cards: [] });
  }

  function applyListUpdated({ list }: EventData<'list:updated'>) {
    const found = findList(list.id);
    if (found) found.title = list.title;
  }

  function applyListMoved({ listId, position }: EventData<'list:moved'>) {
    const list = findList(listId);
    if (!board.value || !list) return;
    const { lists } = board.value;
    lists.splice(lists.indexOf(list), 1);
    list.position = position;
    insertSorted(lists, list);
  }

  function applyListDeleted({ listId }: EventData<'list:deleted'>) {
    if (board.value) board.value.lists = board.value.lists.filter((list) => list.id !== listId);
  }

  return {
    board,
    notFound,
    canEdit,
    fetchBoard,
    addList,
    addCard,
    renameList,
    removeList,
    updateCard,
    removeCard,
    moveCard,
    moveList,
    applyCardCreated,
    applyCardUpdated,
    applyCardMoved,
    applyCardDeleted,
    applyListCreated,
    applyListUpdated,
    applyListMoved,
    applyListDeleted,
  };
});
