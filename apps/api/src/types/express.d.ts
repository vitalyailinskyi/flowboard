import type { Role } from '@app/shared';

declare global {
  namespace Express {
    interface Request {
      userId?: number;
      boardId?: number;
      boardRole?: Role;
    }
  }
}

export {};
