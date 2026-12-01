import { type CardInput, type ListInput, hasRole } from '@app/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { type BoardDetail, boardsApi } from '../api/boards';
import { cardsApi } from '../api/cards';
import { ApiError } from '../api/client';
import { listsApi } from '../api/lists';

export const useBoardStore = defineStore('board', () => {
  const board = ref<BoardDetail | null>(null);
  const notFound = ref(false);
  const canEdit = computed(() => board.value !== null && hasRole(board.value.role, 'MEMBER'));
  const findList = (listId: number) => board.value?.lists.find((list) => list.id === listId);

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

  return { board, notFound, canEdit, fetchBoard, addList, addCard, renameList, removeList };
});
