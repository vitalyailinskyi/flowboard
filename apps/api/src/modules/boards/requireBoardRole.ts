import { type Role, hasRole } from '@app/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';

// Turns the :id from the URL into a board id (or undefined if nothing found)
type BoardIdResolver = (id: number) => Promise<number | undefined>;

const sameId: BoardIdResolver = async (id) => id;

export const requireBoardRole =
  (minRole: Role, resolveBoardId = sameId): RequestHandler =>
  async (req, _res, next) => {
    const id = Number(req.params['id']);
    const boardId = Number.isInteger(id) ? await resolveBoardId(id) : undefined;
    if (boardId === undefined) throw new AppError(404, 'Not found');

    const member = await db.orm.public.BoardMember.where({ boardId, userId: req.userId! })
      .select('role')
      .first();
    if (!member) throw new AppError(404, 'Not found');
    if (!hasRole(member.role, minRole)) {
      throw new AppError(403, 'Not enough permissions');
    }

    req.boardId = boardId;
    req.boardRole = member.role;
    next();
  };
