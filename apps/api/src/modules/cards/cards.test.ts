import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../app';
import { addMember, createBoard, createCard, createList, registerUser } from '../../test/helpers';

let owner: Awaited<ReturnType<typeof registerUser>>;
let boardId: number;
let listId: number;

beforeEach(async () => {
  owner = await registerUser('owner@test.com');
  boardId = (await createBoard(owner.user.id)).id;
  listId = (await createList(boardId)).id;
});

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('board access', () => {
  it('hides a board from a user who is not a member', async () => {
    const stranger = await registerUser('stranger@test.com');

    const res = await request(app).get(`/api/boards/${boardId}`).set(auth(stranger.accessToken));

    // 404, not 403: a stranger must not learn that the board exists
    expect(res.status).toBe(404);
  });

  it('lets a viewer read the board', async () => {
    const viewer = await registerUser('viewer@test.com');
    await addMember(boardId, viewer.user.id, 'VIEWER');

    const res = await request(app).get(`/api/boards/${boardId}`).set(auth(viewer.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.board.role).toBe('VIEWER');
  });
});

describe('POST /lists/:id/cards', () => {
  it('forbids a viewer to create a card', async () => {
    const viewer = await registerUser('viewer@test.com');
    await addMember(boardId, viewer.user.id, 'VIEWER');

    const res = await request(app)
      .post(`/api/lists/${listId}/cards`)
      .set(auth(viewer.accessToken))
      .send({ title: 'Nope' });

    expect(res.status).toBe(403);
  });

  it('lets a member create a card at the end of the list', async () => {
    const member = await registerUser('member@test.com');
    await addMember(boardId, member.user.id, 'MEMBER');
    await createCard(listId, 'First', 'a0');

    const res = await request(app)
      .post(`/api/lists/${listId}/cards`)
      .set(auth(member.accessToken))
      .send({ title: 'Second' });

    expect(res.status).toBe(201);
    expect(res.body.card.title).toBe('Second');
    expect(res.body.card.position > 'a0').toBe(true);
  });
});

describe('PATCH /cards/:id/move', () => {
  it('moves a card to another list of the same board', async () => {
    const card = await createCard(listId);
    const target = await createList(boardId, 'Done', 'a1');

    const res = await request(app)
      .patch(`/api/cards/${card.id}/move`)
      .set(auth(owner.accessToken))
      .send({ listId: target.id, position: 'a5' });

    expect(res.status).toBe(200);
    expect(res.body.card).toMatchObject({ listId: target.id, position: 'a5' });
  });

  it('refuses to move a card to a list of another board', async () => {
    const card = await createCard(listId);
    // The owner has access to both boards, but a card must stay on its own board
    const otherBoard = await createBoard(owner.user.id, 'Other');
    const foreignList = await createList(otherBoard.id);

    const res = await request(app)
      .patch(`/api/cards/${card.id}/move`)
      .set(auth(owner.accessToken))
      .send({ listId: foreignList.id, position: 'a5' });

    expect(res.status).toBe(404);
  });

  it('rejects an invalid position', async () => {
    const card = await createCard(listId);

    const res = await request(app)
      .patch(`/api/cards/${card.id}/move`)
      .set(auth(owner.accessToken))
      .send({ listId, position: 'not-a-key' });

    expect(res.status).toBe(400);
  });
});
