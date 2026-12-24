import { TimeSlot } from "@prisma/client";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env";
import { getTodayDateString, isFutureDateString } from "../src/lib/date";
import { dateStringInTimeZone, isValidTimeZone } from "../src/lib/timezone";
import { createReadingSchema } from "../src/validation/readings.schema";
import { app, authHeader, insertReading, registerUser } from "./helpers";

describe("app timezone", () => {
  it("defaults APP_TIMEZONE to Asia/Kolkata", () => {
    expect(env.APP_TIMEZONE).toBe("Asia/Kolkata");
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
  });

  it("computes today from the configured time zone, not the server clock", () => {
    // 2026-12-24T18:29:59Z is 2026-12-24 23:59:59 in Asia/Kolkata.
    expect(dateStringInTimeZone(new Date("2026-12-24T18:29:59Z"), "Asia/Kolkata")).toBe("2026-12-24");
    // 2026-12-24T18:30:00Z is 2026-12-25 00:00:00 in Asia/Kolkata.
    expect(dateStringInTimeZone(new Date("2026-12-24T18:30:00Z"), "Asia/Kolkata")).toBe("2026-12-25");
    expect(dateStringInTimeZone(new Date("2026-12-24T18:30:00Z"), "UTC")).toBe("2026-12-24");

    // 2026-12-25T02:00:00Z is still 2026-12-24 in New York.
    expect(dateStringInTimeZone(new Date("2026-12-25T02:00:00Z"), "America/New_York")).toBe("2026-12-24");
    expect(getTodayDateString(new Date("2026-12-24T19:00:00Z"))).toBe("2026-12-25");
  });

  it("accepts today and rejects tomorrow by Asia/Kolkata date at the UTC boundary", () => {
    // 2026-12-24T19:00:00Z is 2026-12-25 00:30 in Asia/Kolkata, still 24 Dec in UTC.
    const now = new Date("2026-12-24T19:00:00Z");

    expect(getTodayDateString(now)).toBe("2026-12-25");
    expect(isFutureDateString("2026-12-25", now)).toBe(false);
    expect(isFutureDateString("2026-12-26", now)).toBe(true);

    // The same instant is still 24 Dec in UTC, so 25 Dec is in the future there.
    expect(getTodayDateString(now, "UTC")).toBe("2026-12-24");
    expect(isFutureDateString("2026-12-25", now, "UTC")).toBe(true);
  });

  it("applies the time zone rule in reading validation", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-24T19:00:00Z"));

      const today = createReadingSchema.safeParse({
        date: "2026-12-25",
        timeSlot: "MORNING",
        glucoseValue: 110,
      });
      expect(today.success).toBe(true);

      const tomorrow = createReadingSchema.safeParse({
        date: "2026-12-26",
        timeSlot: "MORNING",
        glucoseValue: 110,
      });
      expect(tomorrow.success).toBe(false);
      if (!tomorrow.success) {
        expect(tomorrow.error.flatten().fieldErrors.date).toContain("Future dates are not allowed.");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps stored reading dates as calendar dates with no UTC shift", async () => {
    const user = await registerUser();
    await insertReading(user.id, "2026-12-25", TimeSlot.MORNING, 110);

    const response = await request(app).get("/api/readings").set(authHeader(user));

    expect(response.status).toBe(200);
    expect(response.body.readings[0].date).toBe("2026-12-25");
  });

  it("keeps daily and monthly report boundaries on calendar dates", async () => {
    const user = await registerUser();
    await insertReading(user.id, "2026-01-31", TimeSlot.MORNING, 100);
    await insertReading(user.id, "2026-02-01", TimeSlot.MORNING, 110);
    await insertReading(user.id, "2026-02-28", TimeSlot.AFTER_DINNER, 120);
    await insertReading(user.id, "2026-03-01", TimeSlot.MORNING, 130);

    const daily = await request(app).get("/api/reports/daily?date=2026-02-01").set(authHeader(user));
    expect(daily.status).toBe(200);
    expect(daily.body.report.readings.map((r: { date: string }) => r.date)).toEqual(["2026-02-01"]);

    const monthly = await request(app).get("/api/reports/monthly?date=2026-03-15").set(authHeader(user));
    expect(monthly.status).toBe(200);
    expect(monthly.body.report).toMatchObject({
      startDate: "2026-02-01",
      endDate: "2026-02-28",
      count: 2,
    });
  });
});
