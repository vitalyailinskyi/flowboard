import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
});

export const loginSchema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(1, 'Введите пароль'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export const boardSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(100, 'Максимум 100 символов'),
});

export type BoardInput = z.infer<typeof boardSchema>;

export const roles = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
export type Role = (typeof roles)[number];
const ROLE_RANK: Record<Role, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2, OWNER: 3 };
export const hasRole = (role: Role, minRole: Role) => ROLE_RANK[role] >= ROLE_RANK[minRole];

export const invitationSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']).default('MEMBER'),
});

export type InvitationInput = z.infer<typeof invitationSchema>;
export const memberRoleSchema = z.object({ role: z.enum(roles) });

export const listSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(100, 'Максимум 100 символов'),
});

export type ListInput = z.infer<typeof listSchema>;

type Positioned = { id: number; position: string };

// Fractional keys must be compared by char codes, not by DB collation
export const byPosition = (a: Positioned, b: Positioned) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : a.id - b.id;

export const cardSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(200, 'Максимум 200 символов'),
});

export const cardUpdateSchema = cardSchema
  .extend({
    description: z.string().trim().max(5000, 'Максимум 5000 символов').nullable(),
    dueDate: z.iso.datetime({ offset: true }).nullable(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Нечего обновлять');

export type CardInput = z.infer<typeof cardSchema>;
export type CardUpdateInput = z.infer<typeof cardUpdateSchema>;

const positionSchema = z.string().min(1).max(100);

export const cardMoveSchema = z.object({
  listId: z.number().int().positive(),
  position: positionSchema,
});

export const listMoveSchema = z.object({
  position: positionSchema,
});

export type CardMoveInput = z.infer<typeof cardMoveSchema>;
export type ListMoveInput = z.infer<typeof listMoveSchema>;

export interface CardPayload {
  id: number;
  title: string;
  position: string;
  dueDate: string | null;
}

export interface ListPayload {
  id: number;
  title: string;
  position: string;
}

export interface ServerToClientEvents {
  'card:created': (data: { listId: number; card: CardPayload }) => void;
  'card:updated': (data: { card: CardPayload }) => void;
  'card:moved': (data: { cardId: number; listId: number; position: string }) => void;
  'card:deleted': (data: { cardId: number }) => void;
  'list:created': (data: { list: ListPayload }) => void;
  'list:updated': (data: { list: ListPayload }) => void;
  'list:moved': (data: { listId: number; position: string }) => void;
  'list:deleted': (data: { listId: number }) => void;
  presence: (data: { boardId: number; users: PresenceUser[] }) => void;
}

export interface PresenceUser {
  id: number;
  name: string;
}

export interface ClientToServerEvents {
  'board:join': (boardId: number, ack: (ok: boolean) => void) => void;
  'board:leave': (boardId: number) => void;
}
