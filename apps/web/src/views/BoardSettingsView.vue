<script setup lang="ts">
import { type InvitationInput, hasRole } from '@app/shared';
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { type Board, type Member, boardsApi } from '../api/boards';
import { ApiError } from '../api/client';
import { useAuthStore } from '../stores/auth';

const props = defineProps<{ id: number }>();
const auth = useAuthStore();

const board = ref<Board | null>(null);
const members = ref<Member[]>([]);
const notFound = ref(false);

async function load() {
  try {
    [board.value, members.value] = await Promise.all([
      boardsApi.get(props.id),
      boardsApi.members(props.id),
    ]);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound.value = true;
    else throw e;
  }
}

onMounted(load);

const canManage = computed(() => board.value !== null && hasRole(board.value.role, 'ADMIN'));

const inviteRole = ref<InvitationInput['role']>('MEMBER');
const copied = ref(false);
const inviteError = ref('');

async function copyInvite() {
  inviteError.value = '';
  try {
    const { url } = await boardsApi.invite(props.id, { role: inviteRole.value });
    await navigator.clipboard.writeText(url);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    inviteError.value = 'Не удалось создать ссылку';
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6 p-6">
    <RouterLink to="/" class="link text-sm">← Мои доски</RouterLink>

    <p v-if="notFound">Доска не найдена.</p>

    <template v-else-if="board">
      <h1 class="text-2xl font-bold wrap-break-word">{{ board.title }}</h1>

      <section class="space-y-3 rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <h2 class="text-lg font-semibold">Участники</h2>
        <ul class="divide-y divide-gray-200 dark:divide-gray-700">
          <li
            v-for="member in members"
            :key="member.id"
            class="flex items-center justify-between gap-4 py-2"
          >
            <span class="truncate">
              {{ member.name ?? member.email }}
              <span v-if="member.id === auth.user?.id" class="text-sm text-gray-500">(вы)</span>
            </span>
            <span class="text-xs text-gray-500 uppercase dark:text-gray-400">
              {{ member.role }}
            </span>
          </li>
        </ul>
      </section>

      <section v-if="canManage" class="space-y-3 rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <h2 class="text-lg font-semibold">Пригласить</h2>
        <div class="flex flex-wrap gap-2">
          <select v-model="inviteRole" class="input w-auto">
            <option value="ADMIN">ADMIN</option>
            <option value="MEMBER">MEMBER</option>
            <option value="VIEWER">VIEWER</option>
          </select>
          <button class="btn-primary w-auto px-4" :disabled="copied" @click="copyInvite">
            {{ copied ? 'Скопировано ✓' : 'Скопировать ссылку-приглашение' }}
          </button>
        </div>
        <p v-if="inviteError" class="error-text">{{ inviteError }}</p>
        <p class="text-sm text-gray-500 dark:text-gray-400">Ссылка действует 7 дней.</p>
      </section>
    </template>
  </div>
</template>
