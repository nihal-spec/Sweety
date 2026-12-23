import { PrismaClient } from "@prisma/client";

/**
 * A single Prisma client is shared by the process. In development, tsx watch
 * can reload modules, so the client is cached on globalThis to avoid opening
 * a new connection pool on every reload.
 */
const globalForPrisma = globalThis as unknown as { sweetyPrisma?: PrismaClient };

export const prisma = globalForPrisma.sweetyPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.sweetyPrisma = prisma;
}
