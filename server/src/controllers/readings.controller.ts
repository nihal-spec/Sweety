import type { Request, Response } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { AppError } from "../lib/errors";
import * as readingsService from "../services/readings.service";
import type {
  CreateReadingInput,
  ListReadingsQuery,
  UpdateReadingInput,
} from "../validation/readings.schema";

function currentUserId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required. Please log in.");
  }
  return req.user.id;
}

export const listReadings = asyncHandler(async (req: Request, res: Response) => {
  const query = req.validatedQuery as ListReadingsQuery;
  const { readings, pagination } = await readingsService.listReadings(currentUserId(req), query);
  res.json({ readings, pagination });
});

export const createReading = asyncHandler(async (req: Request, res: Response) => {
  const reading = await readingsService.createReading(
    currentUserId(req),
    req.body as CreateReadingInput,
  );
  res.status(201).json({ reading });
});

export const getReading = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validatedParams as { id: number };
  const reading = await readingsService.getReading(currentUserId(req), id);
  res.json({ reading });
});

export const updateReading = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validatedParams as { id: number };
  const reading = await readingsService.updateReading(
    currentUserId(req),
    id,
    req.body as UpdateReadingInput,
  );
  res.json({ reading });
});

export const deleteReading = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.validatedParams as { id: number };
  await readingsService.deleteReading(currentUserId(req), id);
  res.status(204).send();
});
