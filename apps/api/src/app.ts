import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express from 'express';
import { errorHandler } from './common/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { boardsRouter } from './modules/boards/boards.routes';
import { cardsRouter } from './modules/cards/cards.routes';
import { invitationsRouter } from './modules/invitations/invitations.routes';
import { listsRouter } from './modules/lists/lists.routes';
import path from 'node:path';
import { AppError } from './common/AppError';

// Every API route lives under /api, so the rest of the URL space belongs to the web app
const api = express.Router();
api.get('/health', (_req, res) => res.json({ ok: true }));
api.use('/auth', authRouter);
api.use('/boards', boardsRouter);
api.use('/invitations', invitationsRouter);
api.use('/lists', listsRouter);
api.use('/cards', cardsRouter);
// An unknown API route is a JSON 404, never the web app's index.html
api.use(() => {
  throw new AppError(404, 'Not found');
});

export const app = express();
app.use(cookieParser());
app.use(express.json());
app.use('/api', api);

// In production the same server also serves the built web app: one origin, no CORS
const webDist = process.env['WEB_DIST'];
if (webDist) {
  app.use(express.static(webDist));
  // History mode: any other GET gets index.html, and Vue Router picks the page
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
}
app.use(errorHandler);
