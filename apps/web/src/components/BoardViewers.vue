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

// Full class names, so Tailwind finds them in the source
const COLORS = [
  'bg-blue-600',
  'bg-green-600',
  'bg-purple-600',
  'bg-pink-600',
  'bg-orange-600',
  'bg-teal-600',
  'bg-red-600',
  'bg-indigo-600',
];
const colorOf = (id: number) => COLORS[id % COLORS.length];
</script>

<template>
  <ul v-if="users.length" class="flex -space-x-2" aria-label="Сейчас на доске">
    <li
      v-for="user in shown"
      :key="user.id"
      class="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white ring-2 ring-gray-100 dark:ring-gray-900"
      :class="colorOf(user.id)"
      :title="user.name"
      :style="{ cursor: 'default' }"
    >
      <span class="font-[Roboto]">{{ initial(user.name) }}</span>
    </li>
    <li
      v-if="users.length > MAX"
      class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400 text-xs font-semibold text-white ring-2 ring-gray-100 dark:bg-gray-600 dark:ring-gray-900"
      :title="hiddenNames"
    >
      <span class="font-[Roboto]">+{{ users.length - MAX }}</span>
    </li>
  </ul>
</template>
