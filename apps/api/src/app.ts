import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express from 'express';
import { errorHandler } from './common/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { boardsRouter } from './modules/boards/boards.routes';
import { cardsRouter } from './modules/cards/cards.routes';
import { invitationsRouter } from './modules/invitations/invitations.routes';
import { listsRouter } from './modules/lists/lists.routes';

// Every API route lives under /api, so the rest of the URL space belongs to the web app
const api = express.Router();
api.get('/health', (_req, res) => res.json({ ok: true }));
api.use('/auth', authRouter);
api.use('/boards', boardsRouter);
api.use('/invitations', invitationsRouter);
api.use('/lists', listsRouter);
api.use('/cards', cardsRouter);

export const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api', api);
app.use(errorHandler);
