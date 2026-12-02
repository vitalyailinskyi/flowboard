import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app';
import { db } from './prisma/db';

describe('app', () => {
  it('answers on the root route', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('registers a user', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'ann@test.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ann@test.com');
  });

  it('starts every test with an empty database', async () => {
    expect(await db.orm.public.User.all()).toEqual([]);
  });
});
