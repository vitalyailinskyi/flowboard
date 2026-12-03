import type { Role } from '@app/shared';
import request, { type Response } from 'supertest';
import { app } from '../app';
import { db } from '../prisma/db';

// "refreshToken=abc; Path=/api/auth; HttpOnly" -> "refreshToken=abc"
export function refreshCookie(res: Response): string {
  const cookie = res.get('Set-Cookie')?.find((c) => c.startsWith('refreshToken='));
  if (!cookie) throw new Error('Response has no refreshToken cookie');
  return cookie.split(';')[0]!;
}

export async function registerUser(email: string, password = 'password123') {
  const res = await request(app).post('/api/auth/register').send({ email, password });
  if (res.status !== 201) throw new Error(`Register failed: ${res.status}`);
  return {
    user: res.body.user as { id: number; email: string },
    accessToken: res.body.accessToken as string,
    cookie: refreshCookie(res),
  };
}

// Builds data straight in the database: faster than the API and not under test here
export async function createBoard(ownerId: number, title = 'Board') {
  const board = await db.orm.public.Board.create({ title });
  await db.orm.public.BoardMember.create({ boardId: board.id, userId: ownerId, role: 'OWNER' });
  return board;
}

export async function addMember(boardId: number, userId: number, role: Role) {
  await db.orm.public.BoardMember.create({ boardId, userId, role });
}

export async function createList(boardId: number, title = 'List', position = 'a0') {
  return db.orm.public.List.create({ boardId, title, position });
}

export async function createCard(listId: number, title = 'Card', position = 'a0') {
  return db.orm.public.Card.create({ listId, title, position });
}
