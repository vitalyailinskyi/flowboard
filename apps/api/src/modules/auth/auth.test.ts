import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../app';
import { refreshCookie, registerUser } from '../../test/helpers';

describe('POST /auth/register', () => {
  it('creates a user and sets an httpOnly refresh cookie', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'ann@test.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: 1, email: 'ann@test.com', name: null });
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const cookie = res.get('Set-Cookie')?.[0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Path=/api/auth');
  });

  it('rejects a duplicate email', async () => {
    await registerUser('ann@test.com');

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'ann@test.com', password: 'password123' });

    expect(res.status).toBe(409);
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'ann@test.com', password: '123' });

    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('logs in with the right password', async () => {
    await registerUser('ann@test.com');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ann@test.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('ann@test.com');
  });

  it('rejects a wrong password', async () => {
    await registerUser('ann@test.com');

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ann@test.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });
});

describe('GET /auth/me', () => {
  it('returns the current user for a valid access token', async () => {
    const { accessToken } = await registerUser('ann@test.com');

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('ann@test.com');
  });

  it('rejects a request without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/refresh', () => {
  it('rotates the refresh token', async () => {
    const { cookie } = await registerUser('ann@test.com');

    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(refreshCookie(res)).not.toBe(cookie);
  });

  it('detects reuse of an old token and logs out every session', async () => {
    const { cookie: oldCookie } = await registerUser('ann@test.com');
    const first = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    const newCookie = refreshCookie(first);

    // An attacker replays the stolen, already rotated token
    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    expect(reuse.status).toBe(401);
    expect(reuse.body.message).toBe('Refresh token reuse detected');

    // The legitimate token is revoked too, so the attacker's copy is useless
    const after = await request(app).post('/api/auth/refresh').set('Cookie', newCookie);
    expect(after.status).toBe(401);
  });

  it('rejects a request without a cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/logout', () => {
  it('revokes the refresh token', async () => {
    const { cookie } = await registerUser('ann@test.com');

    const res = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(res.status).toBe(204);

    const refresh = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(refresh.status).toBe(401);
  });
});
