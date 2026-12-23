import { dateStringToUtcDate, getPreviousMonthRange, startOfMonthString } from "../lib/date";
import { prisma } from "../lib/prisma";
import {
  toReadingDto,
  type ReadingDto,
} from "./readings.service";

export type ReportType = "daily" | "month-to-date" | "monthly";

export interface ReportResult {
  type: ReportType;
  startDate: string;
  endDate: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
  readings: ReadingDto[];
}

export interface ReportSummary {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

/** Rounds to one decimal place without floating-point string surprises. */
export function roundToOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function summarizeReadings(readings: Array<{ glucoseValue: number }>): ReportSummary {
  if (readings.length === 0) {
    return { highest: null, lowest: null, average: null, count: 0 };
  }

  let highest = readings[0]!.glucoseValue;
  let lowest = readings[0]!.glucoseValue;
  let sum = 0;

  for (const reading of readings) {
    if (reading.glucoseValue > highest) highest = reading.glucoseValue;
    if (reading.glucoseValue < lowest) lowest = reading.glucoseValue;
    sum += reading.glucoseValue;
  }

  return {
    highest,
    lowest,
    average: roundToOneDecimal(sum / readings.length),
    count: readings.length,
  };
}

export function getReportRange(
  type: ReportType,
  date: string,
): { startDate: string; endDate: string } {
  if (type === "daily") {
    return { startDate: date, endDate: date };
  }
  if (type === "month-to-date") {
    return { startDate: startOfMonthString(date), endDate: date };
  }
  return getPreviousMonthRange(date);
}

/** Builds a report from the authenticated user's readings only. */
export async function generateReport(
  userId: number,
  type: ReportType,
  date: string,
): Promise<ReportResult> {
  const { startDate, endDate } = getReportRange(type, date);

  const readings = await prisma.reading.findMany({
    where: {
      userId,
      date: {
        gte: dateStringToUtcDate(startDate),
        lte: dateStringToUtcDate(endDate),
      },
    },
    orderBy: [{ date: "asc" }, { timeSlot: "asc" }],
  });

  const serialized = readings.map(toReadingDto);

  return {
    type,
    startDate,
    endDate,
    ...summarizeReadings(serialized),
    readings: serialized,
  };
}
