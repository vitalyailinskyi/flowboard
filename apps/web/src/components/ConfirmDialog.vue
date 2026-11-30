<script setup lang="ts">
import { watch } from 'vue';
import { answerConfirm, confirmState } from '../composables/useConfirm';
import BaseModal from './BaseModal.vue';

watch(
  () => confirmState.open,
  (open) => {
    if (!open) answerConfirm(false);
  },
);
</script>

<template>
  <BaseModal v-model:open="confirmState.open" :title="confirmState.options.title">
    <p class="mb-6 text-gray-600 dark:text-gray-300">{{ confirmState.options.message }}</p>
    <div class="flex justify-end gap-2">
      <button type="button" class="btn-secondary" @click="answerConfirm(false)">Отмена</button>
      <button type="button" class="btn-danger" @click="answerConfirm(true)">
        {{ confirmState.options.confirmText ?? 'Подтвердить' }}
      </button>
    </div>
  </BaseModal>
</template>
