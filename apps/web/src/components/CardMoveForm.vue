<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useBoardStore } from '../stores/board';

const props = defineProps<{ cardId: number }>();
const store = useBoardStore();

const lists = computed(() => store.board?.lists ?? []);

// Where the card is now; recalculated after every move
const current = computed(() => {
  for (const list of lists.value) {
    const index = list.cards.findIndex((card) => card.id === props.cardId);
    if (index !== -1) return { listId: list.id, index };
  }
  return undefined;
});

const listId = ref(0);
const index = ref(0);
watch(
  current,
  (place) => {
    if (!place) return;
    listId.value = place.listId;
    index.value = place.index;
  },
  { immediate: true },
);

// In its own list the card only swaps places; another list gets one more slot at the end
const slots = computed(() => {
  const target = lists.value.find((list) => list.id === listId.value);
  if (!target) return 0;
  return target.cards.length + (listId.value === current.value?.listId ? 0 : 1);
});

function selectList(event: Event) {
  listId.value = Number((event.target as HTMLSelectElement).value);
  index.value = slots.value - 1;
}

const unchanged = computed(
  () => listId.value === current.value?.listId && index.value === current.value.index,
);
const moving = ref(false);
const error = ref('');

async function move() {
  if (unchanged.value || moving.value) return;
  moving.value = true;
  error.value = '';
  try {
    await store.moveCard(props.cardId, listId.value, index.value);
  } catch {
    error.value = 'Не удалось переместить';
  } finally {
    moving.value = false;
  }
}
</script>

<template>
  <fieldset v-if="current" class="space-y-1">
    <legend class="mb-1 text-sm text-gray-600 dark:text-gray-300">Переместить</legend>
    <div class="flex gap-2">
      <select :value="listId" class="input min-w-0 flex-1" aria-label="Список" @change="selectList">
        <option v-for="list in lists" :key="list.id" :value="list.id">{{ list.title }}</option>
      </select>
      <select v-model="index" class="input w-20" aria-label="Позиция">
        <option v-for="n in slots" :key="n" :value="n - 1">{{ n }}</option>
      </select>
      <button
        type="button"
        class="btn-secondary shrink-0 disabled:opacity-50"
        :disabled="unchanged || moving"
        @click="move"
      >
        Переместить
      </button>
    </div>
    <p v-if="error" class="error-text">{{ error }}</p>
  </fieldset>
</template>
