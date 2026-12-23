import type { Request, Response } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { AppError } from "../lib/errors";
import * as reportsService from "../services/reports.service";
import type { ReportQuery } from "../validation/reports.schema";

function currentUserId(req: Request): number {
  if (!req.user) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required. Please log in.");
  }
  return req.user.id;
}

function reportHandler(type: reportsService.ReportType) {
  return asyncHandler(async (req: Request, res: Response) => {
    const { date } = req.validatedQuery as ReportQuery;
    const report = await reportsService.generateReport(currentUserId(req), type, date);
    res.json({ report });
  });
}

export const dailyReport = reportHandler("daily");
export const monthToDateReport = reportHandler("month-to-date");
export const monthlyReport = reportHandler("monthly");
