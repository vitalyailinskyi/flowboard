<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue';

defineProps<{ title: string }>();
const open = defineModel<boolean>('open', { required: true });
const dialog = useTemplateRef<HTMLDialogElement>('dialog');

watch(open, (value) => {
  if (value) dialog.value?.showModal();
  else dialog.value?.close();
});

onMounted(() => {
  if (open.value) dialog.value?.showModal();
});
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-white text-gray-900 shadow-xl backdrop:bg-black/50 dark:bg-gray-800 dark:text-gray-100"
    @close="open = false"
    @click.self="open = false"
  >
    <div class="p-6">
      <h2 class="mb-4 text-lg font-semibold">{{ title }}</h2>
      <slot />
    </div>
  </dialog>
</template>
