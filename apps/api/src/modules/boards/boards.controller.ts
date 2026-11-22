import type { RequestHandler } from 'express';
import * as boardsService from './boards.service';

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ board: await boardsService.createBoard(req.userId!, req.body) });
};

export const list: RequestHandler = async (req, res) => {
  res.json({ boards: await boardsService.listBoards(req.userId!) });
};

export const get: RequestHandler = async (req, res) => {
  const board = await boardsService.getBoard(req.boardId!);
  res.json({ board: { ...board, role: req.boardRole } });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ board: await boardsService.updateBoard(req.boardId!, req.body) });
};

export const remove: RequestHandler = async (req, res) => {
  await boardsService.deleteBoard(req.boardId!);
  res.status(204).end();
};
