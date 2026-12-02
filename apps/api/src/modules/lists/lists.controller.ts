import type { RequestHandler } from 'express';
import { broadcast } from '../../realtime/socket';
import * as listsService from './lists.service';

export const create: RequestHandler = async (req, res) => {
  const list = await listsService.createList(req.boardId!, req.body);
  broadcast(req, 'list:created', { list });
  res.status(201).json({ list });
};

export const update: RequestHandler = async (req, res) => {
  const list = await listsService.updateList(Number(req.params['id']), req.body);
  broadcast(req, 'list:updated', { list });
  res.json({ list });
};

export const remove: RequestHandler = async (req, res) => {
  const listId = Number(req.params['id']);
  await listsService.deleteList(listId);
  broadcast(req, 'list:deleted', { listId });
  res.status(204).end();
};

export const move: RequestHandler = async (req, res) => {
  const list = await listsService.moveList(Number(req.params['id']), req.body);
  broadcast(req, 'list:moved', { listId: list.id, position: list.position });
  res.json({ list });
};
