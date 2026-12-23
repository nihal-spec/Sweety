import { TimeSlot } from "@prisma/client";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  app,
  authHeader,
  insertReading,
  registerUser,
} from "./helpers";

describe("reports", () => {
  it("requires authentication", async () => {
    const responses = await Promise.all([
      request(app).get("/api/reports/daily?date=2025-03-10"),
      request(app).get("/api/reports/month-to-date?date=2025-03-10"),
      request(app).get("/api/reports/monthly?date=2025-03-10"),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });

  it.each([
    "/api/reports/daily",
    "/api/reports/daily?date=",
    "/api/reports/daily?date=2025-02-30",
    "/api/reports/month-to-date?date=10-03-2025",
    "/api/reports/monthly?date=invalid",
  ])("validates the date for %s", async (url) => {
    const user = await registerUser();
    const response = await request(app).get(url).set(authHeader(user));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details.fieldErrors.date).toBeDefined();
  });

  describe("daily report", () => {
    it("calculates highest, lowest, one-decimal average, count and slot list", async () => {
      const user = await registerUser();
      const other = await registerUser();

      await insertReading(user.id, "2025-03-10", TimeSlot.MORNING, 100);
      await insertReading(user.id, "2025-03-10", TimeSlot.AFTER_BREAKFAST, 150);
      await insertReading(user.id, "2025-03-10", TimeSlot.AFTER_LUNCH, 101);
      await insertReading(user.id, "2025-03-10", TimeSlot.AFTER_DINNER, 201);
      await insertReading(user.id, "2025-03-09", TimeSlot.MORNING, 500);
      await insertReading(other.id, "2025-03-10", TimeSlot.MORNING, 400);

      const response = await request(app)
        .get("/api/reports/daily?date=2025-03-10")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        type: "daily",
        startDate: "2025-03-10",
        endDate: "2025-03-10",
        highest: 201,
        lowest: 100,
        average: 138,
        count: 4,
      });
      expect(response.body.report.readings.map((r: { timeSlot: string }) => r.timeSlot)).toEqual([
        "MORNING",
        "AFTER_BREAKFAST",
        "AFTER_LUNCH",
        "AFTER_DINNER",
      ]);
    });

    it("rounds the average to exactly one decimal place", async () => {
      const user = await registerUser();
      await insertReading(user.id, "2025-03-10", TimeSlot.MORNING, 100);
      await insertReading(user.id, "2025-03-10", TimeSlot.AFTER_BREAKFAST, 100);
      await insertReading(user.id, "2025-03-10", TimeSlot.AFTER_LUNCH, 101);

      const response = await request(app)
        .get("/api/reports/daily?date=2025-03-10")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report.average).toBe(100.3);
    });

    it("returns a friendly empty result when the day has no readings", async () => {
      const user = await registerUser();
      await insertReading(user.id, "2025-03-10", TimeSlot.MORNING, 100);

      const response = await request(app)
        .get("/api/reports/daily?date=2025-03-11")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toEqual({
        type: "daily",
        startDate: "2025-03-11",
        endDate: "2025-03-11",
        highest: null,
        lowest: null,
        average: null,
        count: 0,
        readings: [],
      });
    });
  });

  describe("month-to-date report", () => {
    it("covers the first day of the selected month through the selected date", async () => {
      const user = await registerUser();
      const other = await registerUser();

      await insertReading(user.id, "2025-02-28", TimeSlot.MORNING, 300); // before range
      await insertReading(user.id, "2025-03-01", TimeSlot.MORNING, 90); // first day
      await insertReading(user.id, "2025-03-05", TimeSlot.AFTER_LUNCH, 140);
      await insertReading(user.id, "2025-03-15", TimeSlot.AFTER_DINNER, 110); // selected date
      await insertReading(user.id, "2025-03-16", TimeSlot.MORNING, 250); // after selected date
      await insertReading(other.id, "2025-03-10", TimeSlot.MORNING, 400); // other user

      const response = await request(app)
        .get("/api/reports/month-to-date?date=2025-03-15")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        type: "month-to-date",
        startDate: "2025-03-01",
        endDate: "2025-03-15",
        highest: 140,
        lowest: 90,
        average: 113.3,
        count: 3,
      });
      expect(response.body.report.readings.map((r: { date: string }) => r.date)).toEqual([
        "2025-03-01",
        "2025-03-05",
        "2025-03-15",
      ]);
    });

    it("returns empty summaries when the month has no readings", async () => {
      const user = await registerUser();
      await insertReading(user.id, "2025-02-28", TimeSlot.MORNING, 90);

      const response = await request(app)
        .get("/api/reports/month-to-date?date=2025-03-15")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        startDate: "2025-03-01",
        endDate: "2025-03-15",
        highest: null,
        lowest: null,
        average: null,
        count: 0,
        readings: [],
      });
    });
  });

  describe("monthly report", () => {
    it("covers the entire previous calendar month only", async () => {
      const user = await registerUser();

      await insertReading(user.id, "2025-01-31", TimeSlot.MORNING, 300); // before range
      await insertReading(user.id, "2025-02-01", TimeSlot.MORNING, 80); // first day
      await insertReading(user.id, "2025-02-14", TimeSlot.AFTER_LUNCH, 160);
      await insertReading(user.id, "2025-02-28", TimeSlot.AFTER_DINNER, 123); // last day
      await insertReading(user.id, "2025-03-01", TimeSlot.MORNING, 250); // after range

      const response = await request(app)
        .get("/api/reports/monthly?date=2025-03-15")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        type: "monthly",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        highest: 160,
        lowest: 80,
        average: 121,
        count: 3,
      });
    });

    it("rolls over to December of the previous year in January", async () => {
      const user = await registerUser();
      await insertReading(user.id, "2024-12-31", TimeSlot.AFTER_DINNER, 155);
      await insertReading(user.id, "2024-11-30", TimeSlot.MORNING, 200); // outside range
      await insertReading(user.id, "2025-01-01", TimeSlot.MORNING, 333); // outside range

      const response = await request(app)
        .get("/api/reports/monthly?date=2025-01-10")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        startDate: "2024-12-01",
        endDate: "2024-12-31",
        highest: 155,
        lowest: 155,
        average: 155,
        count: 1,
      });
    });

    it("handles leap-year February correctly", async () => {
      const user = await registerUser();
      await insertReading(user.id, "2024-02-29", TimeSlot.MORNING, 111);

      const response = await request(app)
        .get("/api/reports/monthly?date=2024-03-05")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toMatchObject({
        startDate: "2024-02-01",
        endDate: "2024-02-29",
        count: 1,
        highest: 111,
        lowest: 111,
        average: 111,
      });
    });

    it("returns an empty previous month when there are no readings", async () => {
      const user = await registerUser();

      const response = await request(app)
        .get("/api/reports/monthly?date=2025-03-15")
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.report).toEqual({
        type: "monthly",
        startDate: "2025-02-01",
        endDate: "2025-02-28",
        highest: null,
        lowest: null,
        average: null,
        count: 0,
        readings: [],
      });
    });
  });
});
