import type { RequestHandler } from 'express';
import { broadcast } from '../../realtime/socket';
import * as cardsService from './cards.service';

const idOf = (req: Parameters<RequestHandler>[0]) => Number(req.params['id']);

export const create: RequestHandler = async (req, res) => {
  const card = await cardsService.createCard(idOf(req), req.body);
  broadcast(req, 'card:created', { listId: idOf(req), card });
  res.status(201).json({ card });
};

export const get: RequestHandler = async (req, res) => {
  res.json({ card: await cardsService.getCard(idOf(req)) });
};

export const update: RequestHandler = async (req, res) => {
  const card = await cardsService.updateCard(idOf(req), req.body);
  broadcast(req, 'card:updated', { card });
  res.json({ card });
};

export const remove: RequestHandler = async (req, res) => {
  await cardsService.deleteCard(idOf(req));
  broadcast(req, 'card:deleted', { cardId: idOf(req) });
  res.status(204).end();
};

export const move: RequestHandler = async (req, res) => {
  const card = await cardsService.moveCard(idOf(req), req.boardId!, req.body);
  broadcast(req, 'card:moved', { cardId: card.id, listId: card.listId, position: card.position });
  res.json({ card });
};
