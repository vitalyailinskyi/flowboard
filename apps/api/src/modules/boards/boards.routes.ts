import { boardSchema } from '@app/shared';
import { Router } from 'express';
import { requireAuth } from '../../common/requireAuth';
import { validate } from '../../common/validate';
import * as controller from './boards.controller';
import { requireBoardRole } from './requireBoardRole';

export const boardsRouter = Router();

boardsRouter.use(requireAuth);

boardsRouter.post('/', validate(boardSchema), controller.create);
boardsRouter.get('/', controller.list);
boardsRouter.get('/:id', requireBoardRole('VIEWER'), controller.get);
boardsRouter.patch('/:id', requireBoardRole('ADMIN'), validate(boardSchema), controller.update);
boardsRouter.delete('/:id', requireBoardRole('OWNER'), controller.remove);
