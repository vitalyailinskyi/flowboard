<script setup lang="ts">
import { type InvitationInput, type Role, hasRole, roles } from '@app/shared';
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { type Board, type Member, boardsApi } from '../api/boards';
import { ApiError } from '../api/client';
import { useConfirm } from '../composables/useConfirm';
import { useAuthStore } from '../stores/auth';

const props = defineProps<{ id: number }>();
const auth = useAuthStore();
const router = useRouter();
const { confirm } = useConfirm();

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

const isOwner = computed(() => board.value?.role === 'OWNER');
const assignableRoles = computed(() =>
  isOwner.value ? roles : roles.filter((role) => role !== 'OWNER'),
);

function canEdit(member: Member) {
  if (!canManage.value || member.id === auth.user?.id) return false;
  return isOwner.value || member.role !== 'OWNER';
}

const actionError = ref('');

function errorText(e: unknown) {
  if (e instanceof ApiError && e.status === 409) {
    return 'На доске должен остаться хотя бы один владелец';
  }
  if (e instanceof ApiError && e.status === 403) return 'Недостаточно прав';
  return 'Что-то пошло не так';
}

async function run(action: () => Promise<void>) {
  actionError.value = '';
  try {
    await action();
  } catch (e) {
    actionError.value = errorText(e);
    await load();
  }
}

const changeRole = (member: Member, role: Role) =>
  run(async () => {
    await boardsApi.changeRole(props.id, member.id, role);
    member.role = role;
  });

const removeMember = (member: Member) =>
  run(async () => {
    const ok = await confirm({
      title: 'Удалить участника',
      message: `${member.name ?? member.email} потеряет доступ к доске.`,
      confirmText: 'Удалить',
    });
    if (!ok) return;
    await boardsApi.removeMember(props.id, member.id);
    members.value = members.value.filter((m) => m.id !== member.id);
  });

const leaveBoard = () =>
  run(async () => {
    const ok = await confirm({
      title: 'Покинуть доску',
      message: 'Вернуться можно будет только по новому приглашению.',
      confirmText: 'Покинуть',
    });
    if (!ok) return;
    await boardsApi.removeMember(props.id, auth.user!.id);
    router.push('/');
  });

const deleteBoard = () =>
  run(async () => {
    const ok = await confirm({
      title: 'Удалить доску',
      message: `Доска «${board.value?.title}» будет удалена навсегда вместе с участниками и приглашениями.`,
      confirmText: 'Удалить',
    });
    if (!ok) return;

    await boardsApi.remove(props.id);
    router.push('/');
  });
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6 p-6">
    <RouterLink :to="{ name: 'board', params: { id } }" class="link text-sm">← К доске</RouterLink>

    <p v-if="notFound">Доска не найдена.</p>

    <template v-else-if="board">
      <h1 class="text-2xl font-bold wrap-break-word">{{ board.title }}</h1>
      <p v-if="actionError" class="error-text">{{ actionError }}</p>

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
            <div class="flex shrink-0 items-center gap-3">
              <select
                v-if="canEdit(member)"
                :value="member.role"
                class="input w-auto py-1 text-sm"
                @change="changeRole(member, ($event.target as HTMLSelectElement).value as Role)"
              >
                <option v-for="role in assignableRoles" :key="role" :value="role">
                  {{ role }}
                </option>
              </select>
              <span v-else class="text-xs text-gray-500 uppercase dark:text-gray-400">
                {{ member.role }}
              </span>
              <button
                v-if="canEdit(member)"
                class="text-sm text-red-600 hover:underline dark:text-red-400"
                @click="removeMember(member)"
              >
                Удалить
              </button>
            </div>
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
      <section class="space-y-3 rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <h2 class="text-lg font-semibold">Опасная зона</h2>
        <div class="flex flex-wrap gap-2">
          <button class="btn-secondary" @click="leaveBoard">Покинуть доску</button>
          <button v-if="isOwner" class="btn-danger" @click="deleteBoard">Удалить доску</button>
        </div>
      </section>
    </template>
  </div>
</template>
