import type { Request, Response } from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { AppError } from "../lib/errors";
import * as authService from "../services/auth.service";
import type { LoginInput, RegisterInput } from "../validation/auth.schema";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerUser(req.body as RegisterInput);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body as LoginInput);
  res.json(result);
});

export const me = (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required. Please log in.");
  }

  const { id, name, email, createdAt } = req.user;
  res.json({ user: { id, name, email, createdAt: createdAt.toISOString() } });
};
