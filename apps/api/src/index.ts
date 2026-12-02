import { createServer } from 'node:http';
import { app } from './app';
import { initRealtime } from './realtime/socket';

const server = createServer(app);
initRealtime(server);
server.listen(4000, () => console.log('Server is running on http://localhost:4000'));
