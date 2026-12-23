import { TimeSlot } from "@prisma/client";
import request from "supertest";
import { createApp } from "../src/app";
import { dateStringToUtcDate, utcDateToDateString } from "../src/lib/date";
import { prisma } from "../src/lib/prisma";

export const app = createApp();
export const TEST_PASSWORD = "StrongPass1";

let userCounter = 0;

export interface TestUser {
  id: number;
  name: string;
  email: string;
  token: string;
}

export async function registerUser(name = "Test User"): Promise<TestUser> {
  userCounter += 1;
  const email = `user${userCounter}@example.com`;
  const response = await request(app)
    .post("/api/auth/register")
    .send({ name, email, password: TEST_PASSWORD });

  if (response.status !== 201) {
    throw new Error(`Could not register test user: ${JSON.stringify(response.body)}`);
  }

  return {
    id: response.body.user.id,
    name: response.body.user.name,
    email: response.body.user.email,
    token: response.body.token,
  };
}

export function authHeader(user: TestUser): { Authorization: string } {
  return { Authorization: `Bearer ${user.token}` };
}

export function shiftDate(date: string, days: number): string {
  const value = dateStringToUtcDate(date);
  value.setUTCDate(value.getUTCDate() + days);
  return utcDateToDateString(value);
}

export async function createReading(
  user: TestUser,
  data: { date: string; timeSlot: TimeSlot; glucoseValue: number },
) {
  return request(app).post("/api/readings").set(authHeader(user)).send(data);
}

export async function insertReading(
  userId: number,
  date: string,
  timeSlot: TimeSlot,
  glucoseValue: number,
) {
  return prisma.reading.create({
    data: {
      userId,
      date: dateStringToUtcDate(date),
      timeSlot,
      glucoseValue,
    },
  });
}
