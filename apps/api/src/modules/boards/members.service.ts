import type { Role } from '@app/shared';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';
import { hasRole } from './requireBoardRole';

type Member = { userId: number; role: Role };

export async function listMembers(boardId: number) {
  const rows = await db.orm.public.BoardMember.where({ boardId })
    .select('role')
    .include('user', (user) => user.select('id', 'email', 'name'))
    .orderBy((m) => m.createdAt.asc())
    .all();
  return rows.map(({ role, user }) => ({ ...user, role }));
}

function checkAccess(actor: Member, members: Member[], userId: number, newRole?: Role) {
  const target = members.find((m) => m.userId === userId);
  if (!target) throw new AppError(404, 'Member not found');

  if (actor.userId !== userId && !hasRole(actor.role, 'ADMIN')) {
    throw new AppError(403, 'Not enough permissions');
  }
  if ((target.role === 'OWNER' || newRole === 'OWNER') && actor.role !== 'OWNER') {
    throw new AppError(403, 'Only an owner can manage owners');
  }
  const owners = members.filter((m) => m.role === 'OWNER').length;
  if (target.role === 'OWNER' && newRole !== 'OWNER' && owners === 1) {
    throw new AppError(409, 'Board must have at least one owner');
  }
}

export async function changeRole(boardId: number, actor: Member, userId: number, role: Role) {
  return db.transaction(async (tx) => {
    const members = await tx.orm.public.BoardMember.where({ boardId })
      .select('userId', 'role')
      .forUpdate()
      .all();
    checkAccess(actor, members, userId, role);
    await tx.orm.public.BoardMember.where({ boardId, userId }).update({ role });
    return { userId, role };
  });
}

export async function removeMember(boardId: number, actor: Member, userId: number) {
  await db.transaction(async (tx) => {
    const members = await tx.orm.public.BoardMember.where({ boardId })
      .select('userId', 'role')
      .forUpdate()
      .all();
    checkAccess(actor, members, userId);
    await tx.orm.public.BoardMember.where({ boardId, userId }).delete();
  });
}
