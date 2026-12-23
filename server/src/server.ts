import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./lib/prisma";

async function start() {
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.PORT, "127.0.0.1", () => {
    console.log(`Sweety API listening on http://127.0.0.1:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received. Closing server...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch(async (error) => {
  console.error("Failed to start API:", error);
  await prisma.$disconnect();
  process.exit(1);
});
