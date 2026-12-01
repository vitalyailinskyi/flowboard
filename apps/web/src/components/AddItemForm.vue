<script setup lang="ts">
import type { cardSchema, listSchema } from '@app/shared';
import { PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline';
import { nextTick, ref, useTemplateRef } from 'vue';

const props = defineProps<{
  label: string;
  placeholder: string;
  schema: typeof listSchema | typeof cardSchema;
  submit: (title: string) => Promise<unknown>;
}>();

const open = ref(false);
const title = ref('');
const error = ref('');
const saving = ref(false);
const input = useTemplateRef('input');

async function show() {
  open.value = true;
  await nextTick();
  input.value?.focus();
}

function hide() {
  open.value = false;
  title.value = '';
  error.value = '';
}

async function save() {
  if (saving.value) return;
  const parsed = props.schema.safeParse({ title: title.value });
  if (!parsed.success) {
    error.value = parsed.error.issues[0]?.message ?? '';
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    await props.submit(parsed.data.title);
    title.value = '';
  } catch {
    error.value = 'Не удалось сохранить';
  } finally {
    saving.value = false;
    input.value?.focus();
  }
}
</script>

<template>
  <form v-if="open" class="space-y-2" @submit.prevent="save" @keydown.esc="hide">
    <input ref="input" v-model="title" class="input" :placeholder="placeholder" />
    <p v-if="error" class="error-text">{{ error }}</p>
    <div class="flex items-center gap-2">
      <button type="submit" class="btn-primary w-auto px-4" :disabled="saving">Добавить</button>
      <button
        type="button"
        class="rounded p-2 hover:bg-gray-300 dark:hover:bg-gray-700"
        aria-label="Отмена"
        @click="hide"
      >
        <XMarkIcon class="h-5 w-5" />
      </button>
    </div>
  </form>
  <button
    v-else
    type="button"
    class="flex w-full items-center gap-1 rounded px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-300 dark:text-gray-300 dark:hover:bg-gray-700"
    @click="show"
  >
    <PlusIcon class="h-4 w-4" />
    {{ label }}
  </button>
</template>
