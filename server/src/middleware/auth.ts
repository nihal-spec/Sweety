import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { asyncHandler } from "../lib/asyncHandler";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";

const INVALID_SESSION_MESSAGE = "Your session is invalid or has expired. Please log in again.";

/**
 * Verifies the Bearer JWT, loads the user, and attaches the public user to
 * req.user. Every protected route uses this middleware.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required. Please log in.");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new AppError(401, "UNAUTHENTICATED", "Authentication required. Please log in.");
  }

  let userId: number;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.sub !== "string" || !/^[1-9]\d*$/.test(payload.sub)) {
      throw new Error("Invalid token subject");
    }
    userId = Number(payload.sub);
    if (!Number.isSafeInteger(userId)) throw new Error("Invalid token subject");
  } catch {
    throw new AppError(401, "INVALID_TOKEN", INVALID_SESSION_MESSAGE);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  if (!user) {
    throw new AppError(401, "INVALID_TOKEN", INVALID_SESSION_MESSAGE);
  }

  req.user = user;
  next();
});
