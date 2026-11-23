import { defineStore } from 'pinia';
import { ref } from 'vue';
import { type Board, boardsApi } from '../api/boards';

export const useBoardsStore = defineStore('boards', () => {
  const boards = ref<Board[]>([]);
  const loading = ref(false);
  const error = ref('');

  async function fetchBoards() {
    loading.value = true;
    error.value = '';
    try {
      boards.value = await boardsApi.list();
    } catch {
      error.value = 'Не удалось загрузить доски';
    } finally {
      loading.value = false;
    }
  }

  return { boards, loading, error, fetchBoards };
});
