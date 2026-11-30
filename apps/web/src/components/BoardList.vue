<script setup lang="ts">
import type { List } from '../api/boards';
import CardItem from './CardItem.vue';

defineProps<{ list: List }>();
</script>

<template>
  <section class="flex max-h-full w-72 shrink-0 flex-col rounded-lg bg-gray-200 dark:bg-gray-800">
    <h2 class="px-3 pt-3 pb-2 font-semibold wrap-break-word">{{ list.title }}</h2>
    <ul class="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
      <li v-for="card in list.cards" :key="card.id">
        <CardItem :card="card" />
      </li>
    </ul>
  </section>
</template>
