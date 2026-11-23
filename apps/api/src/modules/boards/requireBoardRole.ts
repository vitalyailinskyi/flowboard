import type { Role } from '@app/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';

const ROLE_RANK: Record<Role, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2, OWNER: 3 };
export const hasRole = (role: Role, minRole: Role) => ROLE_RANK[role] >= ROLE_RANK[minRole];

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
