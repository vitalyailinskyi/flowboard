import { byPosition, type CardInput, type CardMoveInput, type CardUpdateInput } from '@app/shared';
import { generateKeyBetween } from 'fractional-indexing';
import { AppError } from '../../common/AppError';
import { assertValidPosition } from '../../common/position';
import { db } from '../../prisma/db';

const fields = ['id', 'listId', 'title', 'description', 'dueDate', 'position'] as const;

export async function boardIdOfCard(id: number) {
  const card = await db.orm.public.Card.where({ id })
    .select('id')
    .include('list', (list) => list.select('boardId'))
    .first();
  return card?.list?.boardId;
}

export async function createCard(listId: number, { title }: CardInput) {
  const cards = await db.orm.public.Card.where({ listId }).select('id', 'position').all();
  const last = cards.sort(byPosition).at(-1)?.position ?? null;
  return db.orm.public.Card.select(...fields).create({
    listId,
    title,
    position: generateKeyBetween(last, null),
  });
}

export async function getCard(id: number) {
  const card = await db.orm.public.Card.where({ id })
    .select(...fields)
    .first();
  if (!card) throw new AppError(404, 'Card not found');
  return card;
}

export async function updateCard(id: number, data: CardUpdateInput) {
  const card = await db.orm.public.Card.where({ id })
    .select(...fields)
    .update(data);
  if (!card) throw new AppError(404, 'Card not found');
  return card;
}

export async function deleteCard(id: number) {
  await db.orm.public.Card.where({ id }).delete();
}

export async function moveCard(id: number, boardId: number, { listId, position }: CardMoveInput) {
  assertValidPosition(position);
  const list = await db.orm.public.List.where({ id: listId, boardId }).select('id').first();
  if (!list) throw new AppError(404, 'List not found');

  const card = await db.orm.public.Card.where({ id })
    .select(...fields)
    .update({ listId, position });
  if (!card) throw new AppError(404, 'Card not found');
  return card;
}
