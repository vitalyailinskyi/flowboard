import type { InvitationInput } from '@app/shared';
import { randomBytes } from 'node:crypto';
import { AppError } from '../../common/AppError';
import { db } from '../../prisma/db';
import { hashToken } from '../auth/tokens';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createInvitation(boardId: number, { role }: InvitationInput) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS).toISOString();
  await db.orm.public.Invitation.create({ boardId, role, tokenHash: hashToken(token), expiresAt });
  return { url: `${process.env['WEB_ORIGIN']}/invite/${token}`, role, expiresAt };
}

export async function acceptInvitation(token: string, userId: number) {
  const invitation = await db.orm.public.Invitation.where({ tokenHash: hashToken(token) }).first();
  if (!invitation || new Date(invitation.expiresAt) < new Date()) {
    throw new AppError(404, 'Invitation not found or expired');
  }

  const { boardId, role } = invitation;
  const member = await db.orm.public.BoardMember.where({ boardId, userId }).first();
  if (!member) await db.orm.public.BoardMember.create({ boardId, userId, role });
  return { boardId };
}
