import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const healthMock = vi.hoisted(() => ({
  checkDatabase: vi.fn(),
  actual: undefined as (() => Promise<void>) | undefined,
}));

vi.mock("../src/lib/health", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/lib/health")>();
  healthMock.actual = actual.checkDatabase;
  return {
    ...actual,
    checkDatabase: () => healthMock.checkDatabase(),
  };
});

import { createApp } from "../src/app";

const app = createApp();

describe("health endpoint", () => {
  beforeEach(() => {
    healthMock.checkDatabase.mockReset();
    healthMock.checkDatabase.mockImplementation(() => healthMock.actual!());
  });

  it("returns 200 when the database is reachable", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("returns 503 without leaking details when the database is unavailable", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    healthMock.checkDatabase.mockRejectedValueOnce(
      new Error("connect ECONNREFUSED postgresql://sweety:secret-password@db.example.com/sweety"),
    );

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "error", message: "Database unavailable." });
    expect(response.text).not.toContain("secret-password");
    expect(response.text).not.toContain("ECONNREFUSED");
    expect(response.text).not.toContain("postgresql");
    expect(consoleSpy).toHaveBeenCalledWith("Health check failed: Error");
  });
});
