// backend/src/db/prisma.ts
import { PrismaClient } from "@prisma/client";

// In dev, we use a global variable to avoid
// exhausting the connection pool when Next.js / ts-node-dev
// reloads the code on every change.
declare global {
  // allow global `prisma` to be re-used across module reloads
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

const prismaClient =
  global.prisma ??
  new PrismaClient({
    log: ['query', 'info', 'warn', 'error'], // remove or adjust in prod
  });

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prismaClient;
}

export const prisma = prismaClient;
export default prisma;
