import type { RequestHandler } from 'express';
import * as invitationsService from './invitations.service';

export const create: RequestHandler = async (req, res) => {
  const invitation = await invitationsService.createInvitation(req.boardId!, req.body);
  res.status(201).json({ invitation });
};

export const accept: RequestHandler = async (req, res) => {
  res.json(await invitationsService.acceptInvitation(String(req.params['token']), req.userId!));
};
