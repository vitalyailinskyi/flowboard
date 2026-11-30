<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { boardsApi } from '../api/boards';
import { ApiError } from '../api/client';

const props = defineProps<{ token: string }>();
const router = useRouter();
const error = ref('');

onMounted(async () => {
  try {
    const { boardId } = await boardsApi.acceptInvite(props.token);
    router.replace({ name: 'board-settings', params: { id: boardId } });
  } catch (e) {
    error.value =
      e instanceof ApiError && e.status === 404
        ? 'Приглашение не найдено или срок его действия истёк.'
        : 'Не удалось принять приглашение.';
  }
});
</script>

<template>
  <div class="flex min-h-screen items-center justify-center p-4">
    <div class="card text-center">
      <template v-if="error">
        <p>{{ error }}</p>
        <RouterLink to="/" class="link">К моим доскам</RouterLink>
      </template>
      <p v-else>Принимаем приглашение…</p>
    </div>
  </div>
</template>
