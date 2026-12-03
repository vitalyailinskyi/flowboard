import { createServer } from 'node:http';
import { app } from './app';
import { initRealtime } from './realtime/socket';

const server = createServer(app);
initRealtime(server);
const port = Number(process.env['PORT'] ?? 4000);
server.listen(port, () => console.log(`Server is running on port ${port}`));

// In Docker the app runs as PID 1, which gets no default handling of stop signals:
// without this, Ctrl+C is ignored and `docker stop` has to kill it after 10 seconds
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    process.exit(0);
  });
}
