import { byPosition, type BoardInput } from '@app/shared';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';

export async function createBoard(userId: number, { title }: BoardInput) {
  return db.transaction(async (tx) => {
    const board = await tx.orm.public.Board.select('id', 'title', 'createdAt').create({ title });
    await tx.orm.public.BoardMember.create({ boardId: board.id, userId, role: 'OWNER' });
    return { ...board, role: 'OWNER' as const };
  });
}

export async function listBoards(userId: number) {
  const memberships = await db.orm.public.BoardMember.where({ userId })
    .select('role')
    .include('board', (board) => board.select('id', 'title', 'createdAt'))
    .orderBy((m) => m.createdAt.desc())
    .all();
  return memberships.map(({ role, board }) => ({ ...board, role }));
}

export async function getBoard(boardId: number) {
  const board = await db.orm.public.Board.where({ id: boardId })
    .select('id', 'title', 'createdAt')
    .include('lists', (list) =>
      list
        .select('id', 'title', 'position')
        .include('cards', (card) => card.select('id', 'title', 'position', 'dueDate')),
    )
    .first();
  if (!board) throw new AppError(404, 'Board not found');
  const lists = board.lists
    .sort(byPosition)
    .map((list) => ({ ...list, cards: list.cards.sort(byPosition) }));
  return { ...board, lists };
}

export async function updateBoard(boardId: number, { title }: BoardInput) {
  const board = await db.orm.public.Board.where({ id: boardId })
    .select('id', 'title', 'createdAt')
    .update({ title });
  if (!board) throw new AppError(404, 'Board not found');
  return board;
}

export async function deleteBoard(boardId: number) {
  await db.orm.public.Board.where({ id: boardId }).delete();
}
