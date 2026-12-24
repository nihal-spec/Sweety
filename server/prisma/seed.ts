import "dotenv/config";
import { PrismaClient, TimeSlot } from "@prisma/client";
import bcrypt from "bcrypt";
import { DEFAULT_APP_TIMEZONE, dateStringInTimeZone } from "../src/lib/timezone";

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@sweety.app";
const DEMO_PASSWORD = "Sweety123!";
const DEMO_NAME = "Felipe Demo";

/** Converts a YYYY-MM-DD calendar date to the UTC-midnight value stored in a DATE column. */
function dateStringToUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day));
}

function clampGlucose(value: number): number {
  return Math.min(600, Math.max(40, Math.round(value)));
}

/**
 * Demo data covers the whole previous calendar month and the current month up
 * to today. Today always gets all four readings so the dashboard is populated.
 */
async function main() {
  const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, rounds);

  // Re-running the seed replaces only the demo account. Readings cascade.
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const user = await prisma.user.create({
    data: {
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash,
    },
  });

  // "Today" follows the same time zone as the API so demo data lines up with the app.
  const timeZone = process.env.APP_TIMEZONE?.trim() || DEFAULT_APP_TIMEZONE;
  const today = dateStringToUtcDate(dateStringInTimeZone(new Date(), timeZone));
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));

  // Typical starting points for each slot (mg/dL).
  const baseBySlot: Record<TimeSlot, number> = {
    MORNING: 96,
    AFTER_BREAKFAST: 142,
    AFTER_LUNCH: 128,
    AFTER_DINNER: 146,
  };

  const rows: Array<{
    userId: number;
    date: Date;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }> = [];

  let dayIndex = 0;
  for (const cursor = new Date(start); cursor <= today; cursor.setUTCDate(cursor.getUTCDate() + 1), dayIndex += 1) {
    const isToday = cursor.getTime() === today.getTime();
    const isPreviousMonth =
      cursor.getUTCMonth() !== today.getUTCMonth() || cursor.getUTCFullYear() !== today.getUTCFullYear();

    // Leave a few rest days in the previous month so data feels natural.
    if (isPreviousMonth && dayIndex % 11 === 4) continue;

    Object.values(TimeSlot).forEach((timeSlot, slotIndex) => {
      const wave = Math.sin(dayIndex * 0.62 + slotIndex * 1.3) * 12;
      const drift = ((dayIndex * 7 + slotIndex * 13) % 19) - 9;
      const weekendTreat =
        (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6) && slotIndex >= 1 ? 9 : 0;
      const todayValues: Record<TimeSlot, number> = {
        MORNING: 98,
        AFTER_BREAKFAST: 136,
        AFTER_LUNCH: 124,
        AFTER_DINNER: 141,
      };

      rows.push({
        userId: user.id,
        date: cursor,
        timeSlot,
        glucoseValue: isToday
          ? todayValues[timeSlot]
          : clampGlucose(baseBySlot[timeSlot] + wave + drift + weekendTreat),
      });
    });
  }

  await prisma.reading.createMany({ data: rows });

  console.log("Seed complete.");
  console.log(`Demo user: ${DEMO_EMAIL}`);
  console.log(`Demo password: ${DEMO_PASSWORD}`);
  console.log(`Readings created: ${rows.length}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
