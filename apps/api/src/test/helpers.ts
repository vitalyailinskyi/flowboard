import request, { type Response } from 'supertest';
import { app } from '../app';

// "refreshToken=abc; Path=/auth; HttpOnly" -> "refreshToken=abc"
export function refreshCookie(res: Response): string {
  const cookie = res.get('Set-Cookie')?.find((c) => c.startsWith('refreshToken='));
  if (!cookie) throw new Error('Response has no refreshToken cookie');
  return cookie.split(';')[0]!;
}

export async function registerUser(email: string, password = 'password123') {
  const res = await request(app).post('/auth/register').send({ email, password });
  if (res.status !== 201) throw new Error(`Register failed: ${res.status}`);
  return {
    user: res.body.user as { id: number; email: string },
    accessToken: res.body.accessToken as string,
    cookie: refreshCookie(res),
  };
}
