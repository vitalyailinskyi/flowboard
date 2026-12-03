import { createServer } from 'node:http';
import { app } from './app';
import { initRealtime } from './realtime/socket';

const server = createServer(app);
initRealtime(server);
const port = Number(process.env['PORT'] ?? 4000);
server.listen(port, () => console.log(`Server is running on port ${port}`));
