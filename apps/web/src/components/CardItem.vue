<script setup lang="ts">
import type { Card } from '../api/boards';

defineProps<{ card: Card }>();
</script>

<template>
  <div class="rounded-md bg-white px-3 py-2 text-sm shadow-sm wrap-break-word dark:bg-gray-700">
    {{ card.title }}
  </div>
</template>
