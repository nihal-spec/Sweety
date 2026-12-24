import path from "node:path";
import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

// Tests always use the dedicated test database from .env.test.
dotenv.config({ path: path.resolve(process.cwd(), ".env.test"), override: true });

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/globalSetup.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    maxWorkers: 1,
    sequence: { concurrent: false },
    testTimeout: 20_000,
    hookTimeout: 30_000,
    restoreMocks: true,
  },
});
