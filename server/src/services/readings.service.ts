import { Prisma, type Reading, type TimeSlot } from "@prisma/client";
import { dateStringToUtcDate, utcDateToDateString } from "../lib/date";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import type { CreateReadingInput, ListReadingsQuery, UpdateReadingInput } from "../validation/readings.schema";

export interface ReadingDto {
  id: number;
  userId: number;
  date: string;
  timeSlot: TimeSlot;
  glucoseValue: number;
  createdAt: string;
  updatedAt: string;
}

export function toReadingDto(reading: Reading): ReadingDto {
  return {
    id: reading.id,
    userId: reading.userId,
    date: utcDateToDateString(reading.date),
    timeSlot: reading.timeSlot,
    glucoseValue: reading.glucoseValue,
    createdAt: reading.createdAt.toISOString(),
    updatedAt: reading.updatedAt.toISOString(),
  };
}

function notFound(): AppError {
  return new AppError(404, "READING_NOT_FOUND", "Reading not found.");
}

/**
 * Translates database constraint failures into safe API errors. The unique
 * index on (user_id, date, time_slot) handles concurrent duplicate writes.
 */
function rethrowReadingError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      throw new AppError(
        409,
        "DUPLICATE_READING",
        "You already have a reading for this time slot on this date.",
      );
    }
    if (error.code === "P2025") {
      throw notFound();
    }
    if (error.code === "P2003") {
      throw new AppError(401, "INVALID_TOKEN", "Your session is invalid. Please log in again.");
    }
  }
  throw error;
}

export interface ListReadingsResult {
  readings: ReadingDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function listReadings(
  userId: number,
  query: ListReadingsQuery,
): Promise<ListReadingsResult> {
  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (query.from) dateFilter.gte = dateStringToUtcDate(query.from);
  if (query.to) dateFilter.lte = dateStringToUtcDate(query.to);

  const where = {
    userId,
    ...(query.from || query.to ? { date: dateFilter } : {}),
  };

  const [total, readings] = await prisma.$transaction([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      orderBy: [{ date: query.order }, { timeSlot: query.order }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    readings: readings.map(toReadingDto),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getReading(userId: number, readingId: number): Promise<ReadingDto> {
  // Ownership is part of the query, so another user's reading is simply "not found".
  const reading = await prisma.reading.findFirst({ where: { id: readingId, userId } });
  if (!reading) throw notFound();
  return toReadingDto(reading);
}

export async function createReading(userId: number, input: CreateReadingInput): Promise<ReadingDto> {
  try {
    const reading = await prisma.reading.create({
      data: {
        userId,
        date: dateStringToUtcDate(input.date),
        timeSlot: input.timeSlot,
        glucoseValue: input.glucoseValue,
      },
    });
    return toReadingDto(reading);
  } catch (error) {
    rethrowReadingError(error);
  }
}

export async function updateReading(
  userId: number,
  readingId: number,
  input: UpdateReadingInput,
): Promise<ReadingDto> {
  const existing = await prisma.reading.findFirst({ where: { id: readingId, userId } });
  if (!existing) throw notFound();

  try {
    const reading = await prisma.reading.update({
      where: { id: existing.id },
      data: {
        date: dateStringToUtcDate(input.date),
        timeSlot: input.timeSlot,
        glucoseValue: input.glucoseValue,
      },
    });
    return toReadingDto(reading);
  } catch (error) {
    rethrowReadingError(error);
  }
}

export async function deleteReading(userId: number, readingId: number): Promise<void> {
  // deleteMany is atomic and scoped to the owner, so a concurrent delete or a
  // reading owned by someone else affects zero rows and returns 404.
  const result = await prisma.reading.deleteMany({ where: { id: readingId, userId } });
  if (result.count === 0) throw notFound();
}
