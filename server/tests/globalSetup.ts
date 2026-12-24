import { execSync } from "node:child_process";
import path from "node:path";
import dotenv from "dotenv";

/**
 * Applies migrations to the dedicated test database before the test run.
 * The test database URL comes from server/.env.test.
 */
export default function setup() {
  // npm workspace scripts run with the server directory as the working directory.
  const serverRoot = process.cwd();
  dotenv.config({ path: path.join(serverRoot, ".env.test"), override: true });

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Copy server/.env.test.example to server/.env.test.");
  }
  if (!process.env.DATABASE_URL.includes("test")) {
    throw new Error("Refusing to run tests: DATABASE_URL must point to a test database.");
  }

  execSync("npm run db:deploy", {
    cwd: serverRoot,
    env: process.env,
    stdio: "inherit",
  });
}
