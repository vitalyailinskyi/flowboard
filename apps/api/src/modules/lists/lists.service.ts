import { byPosition, type ListInput } from '@app/shared';
import { generateKeyBetween } from 'fractional-indexing';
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