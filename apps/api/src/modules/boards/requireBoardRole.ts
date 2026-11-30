import { type Role, hasRole } from '@app/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';

export const requireBoardRole =
  (minRole: Role): RequestHandler =>
  async (req, _res, next) => {
    const boardId = Number(req.params['id']);
    if (!Number.isInteger(boardId)) throw new AppError(404, 'Board not found');

    const member = await db.orm.public.BoardMember.where({ boardId, userId: req.userId! })
      .select('role')
      .first();
    if (!member) throw new AppError(404, 'Board not found');
    if (!hasRole(member.role, minRole)) {
      throw new AppError(403, 'Not enough permissions');
    }

    req.boardId = boardId;
    req.boardRole = member.role;
    next();
  };
