import { Router } from 'express';
import { requireAuth } from '../../common/requireAuth';
import * as controller from './invitations.controller';

export const invitationsRouter = Router();

invitationsRouter.post('/:token/accept', requireAuth, controller.accept);
