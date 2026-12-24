import { prisma } from "./prisma";

/** Lightweight database connectivity check used by GET /api/health. */
export async function checkDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
