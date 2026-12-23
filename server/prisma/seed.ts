import "dotenv/config";
import { PrismaClient, TimeSlot } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@sweety.app";
const DEMO_PASSWORD = "Sweety123!";
const DEMO_NAME = "Felipe Demo";

/** Converts a local calendar date to the UTC-midnight value stored in a DATE column. */
function toUtcDate(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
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

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);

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
  for (const cursor = new Date(start); cursor <= today; cursor.setDate(cursor.getDate() + 1), dayIndex += 1) {
    const isToday = cursor.getTime() === today.getTime();
    const isPreviousMonth = cursor.getMonth() !== today.getMonth() || cursor.getFullYear() !== today.getFullYear();

    // Leave a few rest days in the previous month so data feels natural.
    if (isPreviousMonth && dayIndex % 11 === 4) continue;

    Object.values(TimeSlot).forEach((timeSlot, slotIndex) => {
      const wave = Math.sin(dayIndex * 0.62 + slotIndex * 1.3) * 12;
      const drift = ((dayIndex * 7 + slotIndex * 13) % 19) - 9;
      const weekendTreat =
        (cursor.getDay() === 0 || cursor.getDay() === 6) && slotIndex >= 1 ? 9 : 0;
      const todayValues: Record<TimeSlot, number> = {
        MORNING: 98,
        AFTER_BREAKFAST: 136,
        AFTER_LUNCH: 124,
        AFTER_DINNER: 141,
      };

      rows.push({
        userId: user.id,
        date: toUtcDate(cursor),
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
