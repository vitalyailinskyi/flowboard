import { boardSchema, invitationSchema, listSchema, memberRoleSchema } from '@app/shared';
import { Router } from 'express';
import { requireAuth } from '../../common/requireAuth';
import { validate } from '../../common/validate';
import * as invitations from '../invitations/invitations.controller';
import * as controller from './boards.controller';
import { requireBoardRole } from './requireBoardRole';
import * as members from './members.controller';
import * as lists from '../lists/lists.controller';

export const boardsRouter = Router();

boardsRouter.use(requireAuth);

boardsRouter.post('/', validate(boardSchema), controller.create);
boardsRouter.get('/', controller.list);
boardsRouter.get('/:id', requireBoardRole('VIEWER'), controller.get);
boardsRouter.patch('/:id', requireBoardRole('ADMIN'), validate(boardSchema), controller.update);
boardsRouter.delete('/:id', requireBoardRole('OWNER'), controller.remove);
boardsRouter.post(
  '/:id/invitations',
  requireBoardRole('ADMIN'),
  validate(invitationSchema),
  invitations.create,
);
boardsRouter.get('/:id/members', requireBoardRole('VIEWER'), members.list);
boardsRouter.patch(
  '/:id/members/:userId',
  requireBoardRole('ADMIN'),
  validate(memberRoleSchema),
  members.changeRole,
);
boardsRouter.delete('/:id/members/:userId', requireBoardRole('VIEWER'), members.remove);
boardsRouter.post('/:id/lists', requireBoardRole('MEMBER'), validate(listSchema), lists.create);
