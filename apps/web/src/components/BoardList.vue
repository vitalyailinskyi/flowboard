<script setup lang="ts">
import { cardSchema, listSchema } from '@app/shared';
import { TrashIcon } from '@heroicons/vue/24/outline';
import type { SortableEvent } from 'sortablejs';
import { nextTick, ref, useTemplateRef } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import type { List } from '../api/boards';
import { useConfirm } from '../composables/useConfirm';
import { useBoardStore } from '../stores/board';
import AddItemForm from './AddItemForm.vue';
import CardItem from './CardItem.vue';

const props = defineProps<{ list: List }>();
const store = useBoardStore();
const { confirm } = useConfirm();

const addCard = (title: string) => store.addCard(props.list.id, { title });

const editing = ref(false);
const draft = ref('');
const titleInput = useTemplateRef('titleInput');

async function startEdit() {
  if (!store.canEdit) return;
  draft.value = props.list.title;
  editing.value = true;
  await nextTick();
  titleInput.value?.select();
}

async function saveTitle() {
  if (!editing.value) return;
  editing.value = false;
  const parsed = listSchema.safeParse({ title: draft.value });
  if (!parsed.success || parsed.data.title === props.list.title) return;
  try {
    await store.renameList(props.list.id, parsed.data);
  } catch {
    // the store has already rolled the title back
  }
}

async function removeList() {
  const ok = await confirm({
    title: 'Удалить список',
    message: `Список «${props.list.title}» будет удалён вместе со всеми карточками.`,
    confirmText: 'Удалить',
  });
  if (ok) await store.removeList(props.list.id);
}

async function onDrop(event: SortableEvent) {
  const toIndex = event.newIndex;
  if (toIndex === undefined || (event.from === event.to && event.oldIndex === toIndex)) return;
  try {
    await store.moveCard(
      Number(event.item.dataset.cardId),
      Number(event.to.dataset.listId),
      toIndex,
    );
  } catch {
    // the store has already reloaded the board
  }
}
</script>

<template>
  <section
    class="board-list flex max-h-full w-72 shrink-0 flex-col rounded-lg bg-gray-200 dark:bg-gray-800 snap-start"
    :data-list-id="list.id"
  >
    <div class="flex items-start gap-1 px-3 pt-3 pb-2">
      <input
        v-if="editing"
        ref="titleInput"
        v-model="draft"
        class="input py-1 font-semibold"
        @keydown.enter="saveTitle"
        @keydown.esc="editing = false"
        @blur="saveTitle"
      />
      <h2
        v-else
        class="min-w-0 flex-1 py-1 font-semibold wrap-break-word"
        :class="{ 'list-handle cursor-grab': store.canEdit }"
        @dblclick="startEdit"
      >
        {{ list.title }}
      </h2>
      <button
        v-if="store.canEdit && !editing"
        type="button"
        class="cursor-pointer shrink-0 rounded p-1.5 text-gray-500 hover:bg-gray-300 hover:text-red-600 dark:text-gray-400 dark:hover:bg-gray-700"
        aria-label="Удалить список"
        title="Удалить список"
        @click="removeList"
      >
        <TrashIcon class="h-5 w-5" />
      </button>
    </div>
    <VueDraggable
      :model-value="list.cards"
      tag="ul"
      group="cards"
      :animation="150"
      :delay="200"
      :delay-on-touch-only="true"
      ghost-class="drag-ghost"
      :force-fallback="true"
      :fallback-on-body="true"
      fallback-class="drag-fallback"
      :disabled="!store.canEdit"
      :data-list-id="list.id"
      class="min-h-10 flex-1 space-y-2 overflow-y-auto px-3 pt-1 pb-2"
      @end="onDrop"
    >
      <li v-for="card in list.cards" :key="card.id" :data-card-id="card.id">
        <CardItem :card="card" />
      </li>
    </VueDraggable>
    <div v-if="store.canEdit" class="px-3 pb-3">
      <AddItemForm
        label="Добавить карточку"
        placeholder="Название карточки"
        :schema="cardSchema"
        :submit="addCard"
      />
    </div>
  </section>
</template>
