import { env } from "../config/env";
import { dateStringInTimeZone } from "./timezone";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Calendar dates cross the API as YYYY-MM-DD strings. Prisma maps PostgreSQL
 * DATE columns to JS Dates at UTC midnight, so all database-facing helpers use
 * UTC getters, while "today" follows the configured APP_TIMEZONE.
 */

export function isValidDateString(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2999) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function dateStringToUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day));
}

export function utcDateToDateString(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Today's calendar date in the configured time zone, formatted as YYYY-MM-DD. */
export function getTodayDateString(
  now: Date = new Date(),
  timeZone: string = env.APP_TIMEZONE,
): string {
  return dateStringInTimeZone(now, timeZone);
}

/** YYYY-MM-DD strings sort chronologically, so string comparison is enough. */
export function isFutureDateString(
  value: string,
  now: Date = new Date(),
  timeZone: string = env.APP_TIMEZONE,
): boolean {
  return value > getTodayDateString(now, timeZone);
}

export function startOfMonthString(value: string): string {
  const [year, month] = value.split("-") as [string, string];
  return `${year}-${month}-01`;
}

/** Full previous calendar month for the month that contains `value`. */
export function getPreviousMonthRange(value: string): { startDate: string; endDate: string } {
  const [year, month] = value.split("-").map(Number) as [number, number, number];
  const first = new Date(Date.UTC(year, month - 2, 1));
  const last = new Date(Date.UTC(year, month - 1, 0));
  return {
    startDate: utcDateToDateString(first),
    endDate: utcDateToDateString(last),
  };
}

/** Inclusive list of every date between two YYYY-MM-DD strings. */
export function enumerateDateStrings(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cursor = dateStringToUtcDate(startDate);
  const end = dateStringToUtcDate(endDate);

  while (cursor.getTime() <= end.getTime()) {
    dates.push(utcDateToDateString(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}
