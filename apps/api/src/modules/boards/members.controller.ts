import type { Request, RequestHandler } from 'express';
import * as membersService from './members.service';

const actorOf = (req: Request) => ({ userId: req.userId!, role: req.boardRole! });

export const list: RequestHandler = async (req, res) => {
  res.json({ members: await membersService.listMembers(req.boardId!) });
};

export const changeRole: RequestHandler = async (req, res) => {
  const userId = Number(req.params['userId']);
  const member = await membersService.changeRole(req.boardId!, actorOf(req), userId, req.body.role);
  res.json({ member });
};

export const remove: RequestHandler = async (req, res) => {
  await membersService.removeMember(req.boardId!, actorOf(req), Number(req.params['userId']));
  res.status(204).end();
};
