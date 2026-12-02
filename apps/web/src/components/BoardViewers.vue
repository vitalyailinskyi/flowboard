<script setup lang="ts">
import type { PresenceUser } from '@app/shared';
import { computed } from 'vue';

const props = defineProps<{ users: PresenceUser[] }>();
const MAX = 4;

const shown = computed(() => props.users.slice(0, MAX));
const hiddenNames = computed(() =>
  props.users
    .slice(MAX)
    .map((user) => user.name)
    .join(', '),
);
const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?';
</script>

<template>
  <ul v-if="users.length" class="flex -space-x-2" aria-label="Сейчас на доске">
    <li
      v-for="user in shown"
      :key="user.id"
      class="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white ring-2 ring-gray-100 dark:ring-gray-900"
      :title="user.name"
      :style="{ cursor: 'default' }"
    >
      {{ initial(user.name) }}
    </li>
    <li
      v-if="users.length > MAX"
      class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400 text-xs font-semibold text-white ring-2 ring-gray-100 dark:bg-gray-600 dark:ring-gray-900"
      :title="hiddenNames"
    >
      +{{ users.length - MAX }}
    </li>
  </ul>
</template>
