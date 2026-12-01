import type { RequestHandler } from 'express';
import * as listsService from './lists.service';

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ list: await listsService.createList(req.boardId!, req.body) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ list: await listsService.updateList(Number(req.params['id']), req.body) });
};

export const remove: RequestHandler = async (req, res) => {
  await listsService.deleteList(Number(req.params['id']));
  res.status(204).end();
};

export const move: RequestHandler = async (req, res) => {
  res.json({ list: await listsService.moveList(Number(req.params['id']), req.body) });
};
