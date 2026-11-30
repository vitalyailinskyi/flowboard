<script setup lang="ts">
import { boardSchema } from '@app/shared';
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import BaseModal from '../components/BaseModal.vue';
import { useAuthStore } from '../stores/auth';
import { useBoardsStore } from '../stores/boards';

const auth = useAuthStore();
const boards = useBoardsStore();

onMounted(boards.fetchBoards);

const showCreate = ref(false);
const title = ref('');
const titleError = ref('');
const creating = ref(false);

function openCreate() {
  title.value = '';
  titleError.value = '';
  showCreate.value = true;
}

async function createBoard() {
  const parsed = boardSchema.safeParse({ title: title.value });
  if (!parsed.success) {
    titleError.value = parsed.error.flatten().fieldErrors.title?.[0] ?? '';
    return;
  }

  creating.value = true;
  try {
    await boards.createBoard(parsed.data);
    showCreate.value = false;
  } catch {
    titleError.value = 'Не удалось создать доску';
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl p-6">
    <header class="mb-6 flex items-center justify-between pr-14">
      <h1 class="text-2xl font-bold">Мои доски</h1>
      <div class="flex items-center gap-3">
        <span class="hidden text-sm text-gray-500 sm:inline dark:text-gray-400">
          {{ auth.user?.email }}
        </span>
        <button class="btn-primary w-auto px-4" @click="openCreate">Новая доска</button>
        <button class="btn-secondary" @click="auth.logout()">Выйти</button>
      </div>
    </header>

    <p v-if="boards.loading">Загрузка...</p>
    <p v-else-if="boards.error" class="error-text">{{ boards.error }}</p>
    <p v-else-if="boards.boards.length === 0" class="text-gray-500 dark:text-gray-400">
      Пока нет ни одной доски.
    </p>
    <ul v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <li v-for="board in boards.boards" :key="board.id">
        <RouterLink
          :to="{ name: 'board-settings', params: { id: board.id } }"
          class="flex h-28 flex-col justify-between rounded-lg bg-blue-600 p-4 text-white shadow hover:bg-blue-700"
        >
          <span class="font-semibold wrap-break-word">{{ board.title }}</span>
          <span class="text-xs uppercase opacity-80">{{ board.role }}</span>
        </RouterLink>
      </li>
    </ul>
    <BaseModal v-model:open="showCreate" title="Новая доска">
      <form class="space-y-4" @submit.prevent="createBoard">
        <div>
          <input v-model="title" class="input" placeholder="Название доски" autofocus />
          <p v-if="titleError" class="error-text">{{ titleError }}</p>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary" @click="showCreate = false">Отмена</button>
          <button type="submit" class="btn-primary w-auto px-4" :disabled="creating">
            {{ creating ? 'Создаём…' : 'Создать' }}
          </button>
        </div>
      </form>
    </BaseModal>
  </div>
</template>
