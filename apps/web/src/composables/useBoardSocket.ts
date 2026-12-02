import { onUnmounted, watch } from 'vue';
import { socket } from '../api/socket';

export function useBoardSocket(boardId: () => number) {
  async function join() {
    const ok = await socket.emitWithAck('board:join', boardId());
    if (!ok) console.warn(`Realtime: cannot join board ${boardId()}`);
  }

  // 'connect' also fires after a reconnect, and the server forgets rooms then
  socket.on('connect', join);
  socket.connect();

  watch(boardId, (_id, oldId) => {
    socket.emit('board:leave', oldId);
    void join();
  });

  onUnmounted(() => {
    socket.off('connect', join);
    socket.disconnect();
  });
}
