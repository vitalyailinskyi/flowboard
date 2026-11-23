<script setup lang="ts">
import { onMounted } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useBoardsStore } from '../stores/boards';

const auth = useAuthStore();
const boards = useBoardsStore();

onMounted(boards.fetchBoards);
</script>

<template>
  <div class="mx-auto max-w-6xl p-6">
    <header class="mb-6 flex items-center justify-between pr-14">
      <h1 class="text-2xl font-bold">Мои доски</h1>
      <div class="flex items-center gap-3">
        <span class="hidden text-sm text-gray-500 sm:inline dark:text-gray-400">
          {{ auth.user?.email }}
        </span>
        <button class="btn-secondary" @click="auth.logout()">Выйти</button>
      </div>
    </header>

    <p v-if="boards.loading">Загрузка...</p>
    <p v-else-if="boards.error" class="error-text">{{ boards.error }}</p>
    <p v-else-if="boards.boards.length === 0" class="text-gray-500 dark:text-gray-400">
      Пока нет ни одной доски.
    </p>
    <ul v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <li
        v-for="board in boards.boards"
        :key="board.id"
        class="flex h-28 flex-col justify-between rounded-lg bg-blue-600 p-4 text-white shadow"
      >
        <span class="font-semibold break-words">{{ board.title }}</span>
        <span class="text-xs uppercase opacity-80">{{ board.role }}</span>
      </li>
    </ul>
  </div>
</template>
