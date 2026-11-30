import type { RequestHandler } from 'express';
import * as listsService from './lists.service';

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ list: await listsService.createList(req.boardId!, req.body) });
};