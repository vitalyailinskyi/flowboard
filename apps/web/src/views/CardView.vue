<script setup lang="ts">
import { type CardUpdateInput, cardUpdateSchema } from '@app/shared';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { type CardDetail, cardsApi } from '../api/cards';
import { ApiError } from '../api/client';
import BaseModal from '../components/BaseModal.vue';
import CardMoveForm from '../components/CardMoveForm.vue';
import { useConfirm } from '../composables/useConfirm';
import { useBoardStore } from '../stores/board';
import { fromDateTimeInput, toDateTimeInput } from '../utils/dueDate';

const props = defineProps<{ id: number; cardId: number }>();
const router = useRouter();
const store = useBoardStore();
const { confirm } = useConfirm();

const open = ref(true);
const card = ref<CardDetail | null>(null);
const notFound = ref(false);
const title = ref('');
const description = ref('');
const dueDate = ref('');
const error = ref('');
const saving = ref(false);

watch(
  () => props.cardId,
  async (cardId) => {
    card.value = null;
    notFound.value = false;
    try {
      const loaded = await cardsApi.get(cardId);
      card.value = loaded;
      title.value = loaded.title;
      description.value = loaded.description ?? '';
      dueDate.value = toDateTimeInput(loaded.dueDate);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) notFound.value = true;
      else throw e;
    }
  },
  { immediate: true },
);

watch(open, (value) => {
  if (!value) router.push({ name: 'board', params: { id: props.id } });
});

// Another member deleted this card (or its list): close instead of showing a stale form
const onBoard = computed(
  () =>
    store.board?.lists.some((list) => list.cards.some((card) => card.id === props.cardId)) ?? false,
);
watch(onBoard, (now, before) => {
  if (before && !now) open.value = false;
});

async function save() {
  if (!card.value || saving.value) return;

  const patch: CardUpdateInput = {};
  if (title.value.trim() !== card.value.title) patch.title = title.value;
  const newDescription = description.value.trim() || null;
  if (newDescription !== card.value.description) patch.description = newDescription;
  if (dueDate.value !== toDateTimeInput(card.value.dueDate)) {
    patch.dueDate = fromDateTimeInput(dueDate.value);
  }
  if (Object.keys(patch).length === 0) {
    open.value = false;
    return;
  }

  const parsed = cardUpdateSchema.safeParse(patch);
  if (!parsed.success) {
    error.value = parsed.error.issues[0]?.message ?? '';
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    await store.updateCard(card.value.id, parsed.data);
    open.value = false;
  } catch {
    error.value = 'Не удалось сохранить';
  } finally {
    saving.value = false;
  }
}

async function remove() {
  const ok = await confirm({
    title: 'Удалить карточку',
    message: `Карточка «${card.value?.title}» будет удалена навсегда.`,
    confirmText: 'Удалить',
  });
  if (!ok) return;
  await store.removeCard(props.cardId);
  open.value = false;
}
</script>

<template>
  <BaseModal v-model:open="open" title="Карточка">
    <p v-if="notFound">Карточка не найдена.</p>
    <p v-else-if="!card">Загрузка...</p>
    <form v-else class="space-y-4" @submit.prevent="save">
      <label class="block space-y-1">
        <span class="text-sm text-gray-600 dark:text-gray-300">Название</span>
        <input v-model="title" class="input" :disabled="!store.canEdit" />
      </label>
      <label class="block space-y-1">
        <span class="text-sm text-gray-600 dark:text-gray-300">Описание</span>
        <textarea
          v-model="description"
          rows="5"
          class="input resize-y"
          placeholder="Добавьте подробности…"
          :disabled="!store.canEdit"
        />
      </label>
      <label class="block space-y-1">
        <span class="text-sm text-gray-600 dark:text-gray-300">Срок</span>
        <input v-model="dueDate" type="datetime-local" class="input" :disabled="!store.canEdit" />
      </label>
      <CardMoveForm v-if="store.canEdit" :card-id="cardId" />
      <p v-if="error" class="error-text">{{ error }}</p>
      <div v-if="store.canEdit" class="flex items-center gap-2">
        <button type="button" class="btn-danger mr-auto" @click="remove">Удалить</button>
        <button type="button" class="btn-secondary" @click="open = false">Отмена</button>
        <button type="submit" class="btn-primary w-auto px-4" :disabled="saving">Сохранить</button>
      </div>
    </form>
  </BaseModal>
</template>
