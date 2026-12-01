import { cardMoveSchema, cardUpdateSchema } from '@app/shared';
import { Router } from 'express';
import { requireAuth } from '../../common/requireAuth';
import { validate } from '../../common/validate';
import { requireBoardRole } from '../boards/requireBoardRole';
import * as controller from './cards.controller';
import { boardIdOfCard } from './cards.service';

export const cardsRouter = Router();

cardsRouter.use(requireAuth);

cardsRouter.get('/:id', requireBoardRole('VIEWER', boardIdOfCard), controller.get);
cardsRouter.patch(
  '/:id',
  requireBoardRole('MEMBER', boardIdOfCard),
  validate(cardUpdateSchema),
  controller.update,
);
cardsRouter.delete('/:id', requireBoardRole('MEMBER', boardIdOfCard), controller.remove);
cardsRouter.patch(
  '/:id/move',
  requireBoardRole('MEMBER', boardIdOfCard),
  validate(cardMoveSchema),
  controller.move,
);
