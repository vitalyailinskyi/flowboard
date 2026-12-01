<script setup lang="ts">
import { ClockIcon } from '@heroicons/vue/24/outline';
import { RouterLink, useRoute } from 'vue-router';
import type { Card } from '../api/boards';
import { formatDueDate, isOverdue } from '../utils/dueDate';

defineProps<{ card: Card }>();
const route = useRoute();
</script>

<template>
  <RouterLink
    :to="{ name: 'card', params: { id: route.params.id, cardId: card.id } }"
    class="block rounded-md bg-white px-3 py-2 text-sm shadow-sm wrap-break-word hover:ring-2 hover:ring-blue-500 dark:bg-gray-700"
  >
    {{ card.title }}
    <span
      v-if="card.dueDate"
      class="mt-1 flex w-fit items-center gap-1 rounded px-1.5 py-0.5 text-xs"
      :class="
        isOverdue(card.dueDate)
          ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
          : 'text-gray-500 dark:text-gray-400'
      "
    >
      <ClockIcon class="h-4 w-4" />
      {{ formatDueDate(card.dueDate) }}
    </span>
  </RouterLink>
</template>
