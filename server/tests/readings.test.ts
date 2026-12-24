import { TimeSlot } from "@prisma/client";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { getTodayDateString } from "../src/lib/date";
import { prisma } from "../src/lib/prisma";
import {
  app,
  authHeader,
  createReading,
  insertReading,
  registerUser,
  shiftDate,
} from "./helpers";

const PAST_DATE = "2025-03-10";

describe("readings CRUD and validation", () => {
  it("requires authentication for every readings endpoint", async () => {
    const responses = await Promise.all([
      request(app).get("/api/readings"),
      request(app).post("/api/readings").send({ date: PAST_DATE, timeSlot: "MORNING", glucoseValue: 100 }),
      request(app).get("/api/readings/1"),
      request(app).put("/api/readings/1").send({ date: PAST_DATE, timeSlot: "MORNING", glucoseValue: 100 }),
      request(app).delete("/api/readings/1"),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHENTICATED");
    }
  });

  it("creates a reading owned by the token user and returns all required fields", async () => {
    const user = await registerUser();
    const other = await registerUser();

    const response = await request(app).post("/api/readings").set(authHeader(user)).send({
      date: PAST_DATE,
      timeSlot: TimeSlot.AFTER_BREAKFAST,
      glucoseValue: 132,
      // A client-supplied userId must never be accepted.
      userId: other.id,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");

    const created = await request(app).post("/api/readings").set(authHeader(user)).send({
      date: PAST_DATE,
      timeSlot: TimeSlot.AFTER_BREAKFAST,
      glucoseValue: 132,
    });

    expect(created.status).toBe(201);
    expect(created.body.reading).toMatchObject({
      id: expect.any(Number),
      userId: user.id,
      date: PAST_DATE,
      timeSlot: "AFTER_BREAKFAST",
      glucoseValue: 132,
    });
    expect(created.body.reading.createdAt).toEqual(expect.any(String));
    expect(created.body.reading.updatedAt).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(created.body.reading.createdAt))).toBe(false);
  });

  it.each([
    [39, "at least 40"],
    [601, "at most 600"],
    [120.5, "whole number"],
    ["120", "must be a number"],
    [null, "must be a number"],
    [undefined, "is required"],
  ])("rejects invalid glucose value %s with a clear message", async (value, messagePart) => {
    const user = await registerUser();

    const payload: Record<string, unknown> = { date: PAST_DATE, timeSlot: "MORNING" };
    if (value !== undefined) payload.glucoseValue = value;

    const response = await request(app).post("/api/readings").set(authHeader(user)).send(payload);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    const messages = response.body.error.details.fieldErrors.glucoseValue.join(" ");
    expect(messages).toContain(messagePart);
    await expect(prisma.reading.count()).resolves.toBe(0);
  });

  it("accepts boundary values 40 and 600", async () => {
    const user = await registerUser();

    const low = await createReading(user, { date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 40 });
    const high = await createReading(user, {
      date: PAST_DATE,
      timeSlot: TimeSlot.AFTER_DINNER,
      glucoseValue: 600,
    });

    expect(low.status).toBe(201);
    expect(high.status).toBe(201);
  });

  it("validates time slot, date format and required fields", async () => {
    const user = await registerUser();

    const badSlot = await createReading(user, {
      date: PAST_DATE,
      timeSlot: "AFTER_SNACK" as TimeSlot,
      glucoseValue: 120,
    });
    const badDate = await createReading(user, {
      date: "2025-02-30",
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 120,
    });
    const badFormat = await createReading(user, {
      date: "10/03/2025",
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 120,
    });
    const empty = await request(app).post("/api/readings").set(authHeader(user)).send({});

    expect(badSlot.status).toBe(400);
    expect(badSlot.body.error.details.fieldErrors.timeSlot[0]).toContain("Time slot must be one of");
    expect(badDate.status).toBe(400);
    expect(badDate.body.error.details.fieldErrors.date[0]).toContain("valid calendar date");
    expect(badFormat.status).toBe(400);
    expect(empty.status).toBe(400);
    expect(empty.body.error.details.fieldErrors).toMatchObject({
      date: expect.any(Array),
      timeSlot: expect.any(Array),
      glucoseValue: expect.any(Array),
    });
  });

  it("rejects future dates and accepts today", async () => {
    const user = await registerUser();
    const today = getTodayDateString();
    const tomorrow = shiftDate(today, 1);

    const future = await createReading(user, { date: tomorrow, timeSlot: TimeSlot.MORNING, glucoseValue: 110 });
    expect(future.status).toBe(400);
    expect(future.body.error.details.fieldErrors.date).toContain("Future dates are not allowed.");

    const current = await createReading(user, { date: today, timeSlot: TimeSlot.MORNING, glucoseValue: 110 });
    expect(current.status).toBe(201);
  });

  it("rejects a duplicate time slot on the same day for one user", async () => {
    const user = await registerUser();

    const first = await createReading(user, { date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 100 });
    const duplicate = await createReading(user, {
      date: PAST_DATE,
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 105,
    });

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("DUPLICATE_READING");
    expect(duplicate.body.error.message).toBe(
      "You already have a reading for this time slot on this date.",
    );
    await expect(prisma.reading.count()).resolves.toBe(1);
  });

  it("allows the same slot on the same day for different users", async () => {
    const alice = await registerUser("Alice");
    const bob = await registerUser("Bob");

    const first = await createReading(alice, { date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 100 });
    const second = await createReading(bob, { date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 130 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
  });

  it("allows at most four readings per day and rejects a fifth", async () => {
    const user = await registerUser();
    const slots = Object.values(TimeSlot);

    for (const timeSlot of slots) {
      const response = await createReading(user, { date: PAST_DATE, timeSlot, glucoseValue: 120 });
      expect(response.status).toBe(201);
    }

    const fifth = await createReading(user, {
      date: PAST_DATE,
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 125,
    });
    const invalidSlot = await createReading(user, {
      date: PAST_DATE,
      timeSlot: "AFTER_SNACK" as TimeSlot,
      glucoseValue: 125,
    });

    expect(fifth.status).toBe(409);
    expect(fifth.body.error.code).toBe("DUPLICATE_READING");
    expect(invalidSlot.status).toBe(400);
    await expect(prisma.reading.count({ where: { userId: user.id, date: new Date(PAST_DATE) } })).resolves.toBe(4);
  });

  it("handles concurrent duplicate creates safely", async () => {
    const user = await registerUser();

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        createReading(user, { date: PAST_DATE, timeSlot: TimeSlot.AFTER_LUNCH, glucoseValue: 140 }),
      ),
    );

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    for (const response of responses.filter((r) => r.status === 409)) {
      expect(response.body.error.code).toBe("DUPLICATE_READING");
    }
    await expect(prisma.reading.count({ where: { userId: user.id } })).resolves.toBe(1);
  });

  it("enforces the glucose range and slot uniqueness at the database level too", async () => {
    const user = await registerUser();

    await expect(insertReading(user.id, PAST_DATE, TimeSlot.MORNING, 700)).rejects.toThrow();
    await expect(insertReading(user.id, PAST_DATE, TimeSlot.MORNING, 20)).rejects.toThrow();

    await insertReading(user.id, PAST_DATE, TimeSlot.MORNING, 100);
    await expect(insertReading(user.id, PAST_DATE, TimeSlot.MORNING, 101)).rejects.toThrow();

    await expect(prisma.reading.count()).resolves.toBe(1);
  });

  it("lists only the authenticated user's readings with filters and ordering", async () => {
    const alice = await registerUser("Alice");
    const bob = await registerUser("Bob");

    await insertReading(alice.id, "2025-03-01", TimeSlot.MORNING, 90);
    await insertReading(alice.id, "2025-03-05", TimeSlot.AFTER_DINNER, 150);
    await insertReading(alice.id, "2025-03-10", TimeSlot.AFTER_LUNCH, 120);
    await insertReading(bob.id, "2025-03-05", TimeSlot.MORNING, 200);

    const all = await request(app).get("/api/readings").set(authHeader(alice));
    expect(all.status).toBe(200);
    expect(all.body.readings.map((r: { glucoseValue: number }) => r.glucoseValue)).toEqual([120, 150, 90]);
    expect(all.body.readings.every((r: { userId: number }) => r.userId === alice.id)).toBe(true);

    const range = await request(app)
      .get("/api/readings?from=2025-03-01&to=2025-03-05&order=asc")
      .set(authHeader(alice));
    expect(range.status).toBe(200);
    expect(range.body.readings.map((r: { date: string }) => r.date)).toEqual(["2025-03-01", "2025-03-05"]);

    const limited = await request(app).get("/api/readings?limit=1").set(authHeader(alice));
    expect(limited.body.readings).toHaveLength(1);
    expect(limited.body.readings[0].date).toBe("2025-03-10");

    const invalidRange = await request(app)
      .get("/api/readings?from=2025-03-10&to=2025-03-01")
      .set(authHeader(alice));
    expect(invalidRange.status).toBe(400);

    const badLimit = await request(app).get("/api/readings?limit=0").set(authHeader(alice));
    expect(badLimit.status).toBe(400);
  });

  it("paginates readings with total metadata and validates the page parameter", async () => {
    const user = await registerUser();

    for (const [index, date] of ["2025-03-01", "2025-03-02", "2025-03-03", "2025-03-04", "2025-03-05"].entries()) {
      await insertReading(user.id, date, TimeSlot.MORNING, 100 + index);
    }

    const first = await request(app).get("/api/readings?limit=2&page=1").set(authHeader(user));
    expect(first.status).toBe(200);
    expect(first.body.readings.map((r: { date: string }) => r.date)).toEqual(["2025-03-05", "2025-03-04"]);
    expect(first.body.pagination).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 });

    const second = await request(app).get("/api/readings?limit=2&page=2").set(authHeader(user));
    expect(second.status).toBe(200);
    expect(second.body.readings.map((r: { date: string }) => r.date)).toEqual(["2025-03-03", "2025-03-02"]);
    expect(second.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });

    const last = await request(app).get("/api/readings?limit=2&page=3").set(authHeader(user));
    expect(last.body.readings).toHaveLength(1);
    expect(last.body.readings[0].date).toBe("2025-03-01");

    const beyond = await request(app).get("/api/readings?limit=2&page=4").set(authHeader(user));
    expect(beyond.status).toBe(200);
    expect(beyond.body.readings).toEqual([]);
    expect(beyond.body.pagination).toEqual({ page: 4, limit: 2, total: 5, totalPages: 3 });

    const filtered = await request(app)
      .get("/api/readings?from=2025-03-02&to=2025-03-04&limit=1&page=2")
      .set(authHeader(user));
    expect(filtered.body.readings.map((r: { date: string }) => r.date)).toEqual(["2025-03-03"]);
    expect(filtered.body.pagination).toEqual({ page: 2, limit: 1, total: 3, totalPages: 3 });

    for (const badPage of ["0", "-1", "1.5", "abc"]) {
      const response = await request(app).get(`/api/readings?page=${badPage}`).set(authHeader(user));
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("gets, updates and deletes an owned reading", async () => {
    const user = await registerUser();
    const created = await createReading(user, {
      date: PAST_DATE,
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 100,
    });
    const id = created.body.reading.id as number;

    const fetched = await request(app).get(`/api/readings/${id}`).set(authHeader(user));
    expect(fetched.status).toBe(200);
    expect(fetched.body.reading.glucoseValue).toBe(100);

    const updated = await request(app).put(`/api/readings/${id}`).set(authHeader(user)).send({
      date: "2025-03-11",
      timeSlot: TimeSlot.AFTER_DINNER,
      glucoseValue: 165,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.reading).toMatchObject({
      id,
      date: "2025-03-11",
      timeSlot: "AFTER_DINNER",
      glucoseValue: 165,
    });

    const deleted = await request(app).delete(`/api/readings/${id}`).set(authHeader(user));
    expect(deleted.status).toBe(204);
    expect(deleted.text).toBe("");

    const afterDelete = await request(app).get(`/api/readings/${id}`).set(authHeader(user));
    expect(afterDelete.status).toBe(404);
    expect(afterDelete.body.error.code).toBe("READING_NOT_FOUND");
  });

  it("returns clear errors for invalid updates and update conflicts", async () => {
    const user = await registerUser();
    const first = await createReading(user, { date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 100 });
    const second = await createReading(user, {
      date: PAST_DATE,
      timeSlot: TimeSlot.AFTER_LUNCH,
      glucoseValue: 130,
    });

    const invalid = await request(app)
      .put(`/api/readings/${first.body.reading.id}`)
      .set(authHeader(user))
      .send({ date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 900 });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.details.fieldErrors.glucoseValue[0]).toContain("at most 600");

    const conflict = await request(app)
      .put(`/api/readings/${second.body.reading.id}`)
      .set(authHeader(user))
      .send({ date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 130 });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("DUPLICATE_READING");
  });

  it("prevents one user from reading, updating or deleting another user's reading", async () => {
    const owner = await registerUser("Owner");
    const intruder = await registerUser("Intruder");

    const created = await createReading(owner, {
      date: PAST_DATE,
      timeSlot: TimeSlot.MORNING,
      glucoseValue: 100,
    });
    const id = created.body.reading.id as number;

    const read = await request(app).get(`/api/readings/${id}`).set(authHeader(intruder));
    const update = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(intruder))
      .send({ date: PAST_DATE, timeSlot: TimeSlot.MORNING, glucoseValue: 222 });
    const remove = await request(app).delete(`/api/readings/${id}`).set(authHeader(intruder));

    expect(read.status).toBe(404);
    expect(update.status).toBe(404);
    expect(remove.status).toBe(404);

    const stillOwned = await request(app).get(`/api/readings/${id}`).set(authHeader(owner));
    expect(stillOwned.status).toBe(200);
    expect(stillOwned.body.reading.glucoseValue).toBe(100);
  });

  it("validates reading IDs and unknown IDs", async () => {
    const user = await registerUser();

    for (const badId of ["abc", "0", "-3", "1.5"]) {
      const response = await request(app).get(`/api/readings/${badId}`).set(authHeader(user));
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    }

    const missing = await request(app).get("/api/readings/99999").set(authHeader(user));
    expect(missing.status).toBe(404);
  });
});
