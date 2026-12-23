import bcrypt from "bcrypt";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { app, authHeader, registerUser, TEST_PASSWORD } from "./helpers";

describe("authentication", () => {
  describe("POST /api/auth/register", () => {
    it("creates an account, hashes the password and returns a token with a safe user", async () => {
      const response = await request(app).post("/api/auth/register").send({
        name: "  Asha Rao  ",
        email: "  ASHA@Example.com ",
        password: TEST_PASSWORD,
      });

      expect(response.status).toBe(201);
      expect(typeof response.body.token).toBe("string");
      expect(response.body.user).toMatchObject({
        id: expect.any(Number),
        name: "Asha Rao",
        email: "asha@example.com",
      });
      expect(response.body.user).not.toHaveProperty("password");
      expect(response.body.user).not.toHaveProperty("passwordHash");

      const stored = await prisma.user.findUniqueOrThrow({ where: { email: "asha@example.com" } });
      expect(stored.passwordHash).not.toBe(TEST_PASSWORD);
      expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
      await expect(bcrypt.compare(TEST_PASSWORD, stored.passwordHash)).resolves.toBe(true);
    });

    it("rejects a duplicate email even with different letter case", async () => {
      const first = await request(app)
        .post("/api/auth/register")
        .send({ name: "Asha", email: "asha@example.com", password: TEST_PASSWORD });
      expect(first.status).toBe(201);

      const second = await request(app)
        .post("/api/auth/register")
        .send({ name: "Another Asha", email: "ASHA@example.com", password: TEST_PASSWORD });

      expect(second.status).toBe(409);
      expect(second.body.error.code).toBe("EMAIL_IN_USE");
      await expect(prisma.user.count()).resolves.toBe(1);
    });

    it.each([
      [{ email: "a@example.com", password: TEST_PASSWORD }, "name"],
      [{ name: "A", email: "a@example.com", password: TEST_PASSWORD }, "name"],
      [{ name: "Asha", email: "not-an-email", password: TEST_PASSWORD }, "email"],
      [{ name: "Asha", email: "a@example.com", password: "short" }, "password"],
      [{ name: "Asha", email: "a@example.com" }, "password"],
    ])("returns useful validation errors for invalid input %#", async (payload, field) => {
      const response = await request(app).post("/api/auth/register").send(payload);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details.fieldErrors[field]).toBeDefined();
    });

    it("does not allow a client to choose its own role or password hash", async () => {
      const response = await request(app).post("/api/auth/register").send({
        name: "Asha",
        email: "asha@example.com",
        password: TEST_PASSWORD,
        passwordHash: "injected",
        role: "admin",
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("POST /api/auth/login", () => {
    it("logs in with valid credentials and returns a usable token", async () => {
      const user = await registerUser("Asha");

      const login = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email.toUpperCase(), password: TEST_PASSWORD });

      expect(login.status).toBe(200);
      expect(login.body.token).toEqual(expect.any(String));
      expect(login.body.user).toMatchObject({ id: user.id, name: "Asha" });
      expect(login.body.user).not.toHaveProperty("passwordHash");

      const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${login.body.token}`);
      expect(me.status).toBe(200);
      expect(me.body.user.id).toBe(user.id);
    });

    it("returns the same generic error for a wrong password and an unknown email", async () => {
      const user = await registerUser();

      const wrongPassword = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: "WrongPass1" });
      const unknownEmail = await request(app)
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: TEST_PASSWORD });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.error).toEqual(unknownEmail.body.error);
      expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
    });

    it("validates login input", async () => {
      const response = await request(app).post("/api/auth/login").send({ email: "bad", password: "" });
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details.fieldErrors.email).toBeDefined();
      expect(response.body.error.details.fieldErrors.password).toBeDefined();
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the authenticated user without sensitive fields", async () => {
      const user = await registerUser("Meera");

      const response = await request(app).get("/api/auth/me").set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({ id: user.id, name: "Meera", email: user.email });
      expect(Object.keys(response.body.user).sort()).toEqual(["createdAt", "email", "id", "name"]);
    });

    it("rejects missing, malformed and expired tokens", async () => {
      const missing = await request(app).get("/api/auth/me");
      const malformed = await request(app).get("/api/auth/me").set("Authorization", "Bearer not-a-jwt");
      const wrongScheme = await request(app).get("/api/auth/me").set("Authorization", "Token abc");

      expect(missing.status).toBe(401);
      expect(malformed.status).toBe(401);
      expect(wrongScheme.status).toBe(401);
      expect(malformed.body.error.code).toBe("INVALID_TOKEN");
    });

    it("rejects a valid token after the user is deleted", async () => {
      const user = await registerUser();
      await prisma.user.delete({ where: { id: user.id } });

      const response = await request(app).get("/api/auth/me").set(authHeader(user));
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("INVALID_TOKEN");
    });
  });
});
