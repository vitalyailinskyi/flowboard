import { hasRole } from '@app/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { type BoardDetail, boardsApi } from '../api/boards';
import { ApiError } from '../api/client';

export const useBoardStore = defineStore('board', () => {
  const board = ref<BoardDetail | null>(null);
  const notFound = ref(false);
  const canEdit = computed(() => board.value !== null && hasRole(board.value.role, 'MEMBER'));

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

  return { board, notFound, canEdit, fetchBoard };
});
