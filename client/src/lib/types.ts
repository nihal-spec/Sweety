export type TimeSlot = "MORNING" | "AFTER_BREAKFAST" | "AFTER_LUNCH" | "AFTER_DINNER";

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Reading {
  id: number;
  userId: number;
  date: string;
  timeSlot: TimeSlot;
  glucoseValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingInput {
  date: string;
  timeSlot: TimeSlot;
  glucoseValue: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type ReportType = "daily" | "month-to-date" | "monthly";

export interface Report {
  type: ReportType;
  startDate: string;
  endDate: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
  readings: Reading[];
}

export interface ListReadingsParams {
  from?: string;
  to?: string;
  limit?: number;
  page?: number;
  order?: "asc" | "desc";
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
