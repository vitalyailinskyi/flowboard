import type { PresenceUser, ServerToClientEvents } from '@app/shared';
import { onUnmounted, ref, watch } from 'vue';
import { socket } from '../api/socket';
import { useBoardStore } from '../stores/board';

export function useBoardSocket(boardId: () => number) {
  const store = useBoardStore();
  const viewers = ref<PresenceUser[]>([]);
  const onPresence: ServerToClientEvents['presence'] = ({ boardId: id, users }) => {
    if (id === boardId()) viewers.value = users;
  };
  async function join() {
    const ok = await socket.emitWithAck('board:join', boardId());
    if (!ok) console.warn(`Realtime: cannot join board ${boardId()}`);
  }

  let reconnecting = false;
  async function onConnect() {
    await join();
    // Events sent while we were offline are lost: reload once we are back in the room
    if (reconnecting) await store.fetchBoard(boardId());
    reconnecting = true;
  }

  // 'connect' also fires after a reconnect, and the server forgets rooms then
  socket.on('connect', onConnect);
  socket.on('card:created', store.applyCardCreated);
  socket.on('card:updated', store.applyCardUpdated);
  socket.on('card:moved', store.applyCardMoved);
  socket.on('card:deleted', store.applyCardDeleted);
  socket.on('list:created', store.applyListCreated);
  socket.on('list:updated', store.applyListUpdated);
  socket.on('list:moved', store.applyListMoved);
  socket.on('list:deleted', store.applyListDeleted);
  socket.on('presence', onPresence);
  socket.connect();

  watch(boardId, (_id, oldId) => {
    socket.emit('board:leave', oldId);
    void join();
  });

  onUnmounted(() => {
    socket.off('connect', onConnect);
    socket.off('card:created', store.applyCardCreated);
    socket.off('card:updated', store.applyCardUpdated);
    socket.off('card:moved', store.applyCardMoved);
    socket.off('card:deleted', store.applyCardDeleted);
    socket.off('list:created', store.applyListCreated);
    socket.off('list:updated', store.applyListUpdated);
    socket.off('list:moved', store.applyListMoved);
    socket.off('list:deleted', store.applyListDeleted);
    socket.off('presence', onPresence);
    socket.disconnect();
  });

  return { viewers };
}
