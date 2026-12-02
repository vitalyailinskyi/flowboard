import { cardSchema, listMoveSchema, listSchema } from '@app/shared';
import { Router } from 'express';
import { requireAuth } from '../../common/requireAuth';
import { validate } from '../../common/validate';
import { requireBoardRole } from '../boards/requireBoardRole';
import * as cards from '../cards/cards.controller';
import * as controller from './lists.controller';
import { boardIdOfList } from './lists.service';

export const listsRouter = Router();

listsRouter.use(requireAuth);

const member = requireBoardRole('MEMBER', boardIdOfList);

listsRouter.patch('/:id', member, validate(listSchema), controller.update);
listsRouter.delete('/:id', member, controller.remove);
listsRouter.post('/:id/cards', member, validate(cardSchema), cards.create);
listsRouter.patch('/:id/move', member, validate(listMoveSchema), controller.move);
