import { afterAll, beforeEach } from 'vitest';
import { db } from '../prisma/db';

// A safety net: TRUNCATE must never reach the development database
if (!process.env['DATABASE_URL']?.includes('_test')) {
  throw new Error('Tests must run against the test database');
}

beforeEach(async () => {
  await db.execute(
    db.raw
      .sql`TRUNCATE "User", "RefreshToken", "Board", "BoardMember", "Invitation", "List", "Card" RESTART IDENTITY CASCADE`
      .affectedCount()
      .build(),
  );
});

afterAll(async () => {
  await db.close();
});
