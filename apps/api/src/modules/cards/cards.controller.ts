import type { RequestHandler } from 'express';
import * as cardsService from './cards.service';

const idOf = (req: Parameters<RequestHandler>[0]) => Number(req.params['id']);

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ card: await cardsService.createCard(idOf(req), req.body) });
};

export const get: RequestHandler = async (req, res) => {
  res.json({ card: await cardsService.getCard(idOf(req)) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ card: await cardsService.updateCard(idOf(req), req.body) });
};

export const remove: RequestHandler = async (req, res) => {
  await cardsService.deleteCard(idOf(req));
  res.status(204).end();
};

export const move: RequestHandler = async (req, res) => {
  res.json({ card: await cardsService.moveCard(idOf(req), req.boardId!, req.body) });
};
