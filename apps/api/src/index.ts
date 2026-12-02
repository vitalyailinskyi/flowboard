import cookieParser from 'cookie-parser';
import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import { errorHandler } from './common/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { boardsRouter } from './modules/boards/boards.routes';
import { cardsRouter } from './modules/cards/cards.routes';
import { invitationsRouter } from './modules/invitations/invitations.routes';
import { listsRouter } from './modules/lists/lists.routes';
import { initRealtime } from './realtime/socket';

const app = express();
app.use(cors({ origin: process.env['WEB_ORIGIN'], credentials: true }));
app.use(cookieParser());

app.use(express.json());

app.get('/', (_req, res) => res.json({ ok: true }));
app.use('/auth', authRouter);
app.use('/boards', boardsRouter);
app.use('/invitations', invitationsRouter);
app.use('/lists', listsRouter);
app.use('/cards', cardsRouter);

app.use(errorHandler);
const server = createServer(app);
initRealtime(server);
server.listen(4000, () => console.log('Server is running on http://localhost:4000'));
