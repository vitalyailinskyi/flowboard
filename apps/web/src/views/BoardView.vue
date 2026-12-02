<script setup lang="ts">
import { listSchema } from '@app/shared';
import { Cog6ToothIcon } from '@heroicons/vue/24/outline';
import type { SortableEvent } from 'sortablejs';
import { watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { RouterLink, RouterView } from 'vue-router';
import AddItemForm from '../components/AddItemForm.vue';
import BoardList from '../components/BoardList.vue';
import BoardViewers from '../components/BoardViewers.vue';
import { useBoardSocket } from '../composables/useBoardSocket';
import { useBoardStore } from '../stores/board';

const props = defineProps<{ id: number }>();
const store = useBoardStore();

watch(
  () => props.id,
  (id) => store.fetchBoard(id),
  { immediate: true },
);

const { viewers } = useBoardSocket(() => props.id);

const addList = (title: string) => store.addList({ title });
async function onListDrop(event: SortableEvent) {
  const toIndex = event.newDraggableIndex;
  if (toIndex === undefined || toIndex === event.oldDraggableIndex) return;
  try {
    await store.moveList(Number(event.item.dataset.listId), toIndex);
  } catch {
    // the store has already reloaded the board
  }
}
</script>

<template>
  <div class="flex h-dvh flex-col">
    <header class="flex items-center gap-3 px-4 py-3 pr-16">
      <RouterLink to="/" class="link shrink-0 text-sm">← Мои доски</RouterLink>
      <template v-if="store.board">
        <h1 class="min-w-0 truncate text-xl font-bold">{{ store.board.title }}</h1>
        <RouterLink
          :to="{ name: 'board-settings', params: { id } }"
          class="shrink-0 rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-700"
          aria-label="Настройки доски"
        >
          <Cog6ToothIcon class="h-6 w-6" />
        </RouterLink>
        <BoardViewers :users="viewers" class="ml-auto" />
      </template>
    </header>

    <p v-if="store.notFound" class="px-4">Доска не найдена.</p>
    <p v-else-if="!store.board" class="px-4">Загрузка...</p>
    <VueDraggable
      v-else
      :model-value="store.board.lists"
      tag="main"
      group="lists"
      draggable=".board-list"
      handle=".list-handle"
      :animation="150"
      :delay="200"
      :delay-on-touch-only="true"
      ghost-class="drag-ghost"
      :force-fallback="true"
      :fallback-on-body="true"
      fallback-class="drag-fallback"
      :disabled="!store.canEdit"
      class="flex min-h-0 flex-1 snap-x snap-mandatory has-[.drag-ghost]:snap-none scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-4"
      @end="onListDrop"
    >
      <BoardList v-for="list in store.board.lists" :key="list.id" :list="list" />
      <div
        v-if="store.canEdit"
        class="w-72 shrink-0 rounded-lg bg-gray-200/60 p-3 dark:bg-gray-800/60 snap-start"
      >
        <AddItemForm
          label="Добавить список"
          placeholder="Название списка"
          :schema="listSchema"
          :submit="addList"
        />
      </div>
      <p v-else-if="store.board.lists.length === 0" class="text-gray-500 dark:text-gray-400">
        Пока нет ни одного списка.
      </p>
    </VueDraggable>
    <RouterView />
  </div>
</template>
