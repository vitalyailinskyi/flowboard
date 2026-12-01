import { byPosition, type ListInput, type ListMoveInput } from '@app/shared';
import { generateKeyBetween } from 'fractional-indexing';
import { AppError } from '../../common/AppError';
import { assertValidPosition } from '../../common/position';
import { db } from '../../prisma/db';

export async function createList(boardId: number, { title }: ListInput) {
  const lists = await db.orm.public.List.where({ boardId }).select('id', 'position').all();
  const last = lists.sort(byPosition).at(-1)?.position ?? null;
  return db.orm.public.List.select('id', 'title', 'position').create({
    boardId,
    title,
    position: generateKeyBetween(last, null),
  });
}

export async function boardIdOfList(id: number) {
  const list = await db.orm.public.List.where({ id }).select('boardId').first();
  return list?.boardId;
}

export async function updateList(id: number, { title }: ListInput) {
  const list = await db.orm.public.List.where({ id })
    .select('id', 'title', 'position')
    .update({ title });
  if (!list) throw new AppError(404, 'List not found');
  return list;
}

export async function deleteList(id: number) {
  await db.orm.public.List.where({ id }).delete();
}

export async function moveList(id: number, { position }: ListMoveInput) {
  assertValidPosition(position);
  const list = await db.orm.public.List.where({ id })
    .select('id', 'title', 'position')
    .update({ position });
  if (!list) throw new AppError(404, 'List not found');
  return list;
}
