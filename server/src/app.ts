import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { AppError } from "./lib/errors";
import { checkDatabase } from "./lib/health";
import apiRouter from "./routes";

/** Builds the Express app without starting a listener (used by tests too). */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", async (_req, res) => {
    try {
      await checkDatabase();
      res.json({ status: "ok" });
    } catch (error) {
      // Log only the error type so connection strings never reach the logs or the response.
      console.error(`Health check failed: ${error instanceof Error ? error.name : "unknown error"}`);
      res.status(503).json({ status: "error", message: "Database unavailable." });
    }
  });

  app.use("/api", apiRouter);

  // Unknown API routes return the same JSON envelope as other errors.
  app.use("/api", (_req, _res, next) => {
    next(new AppError(404, "NOT_FOUND", "The requested resource was not found."));
  });

  // In production the built React app can be served from the same origin.
  if (env.SERVE_CLIENT) {
    const clientDist = path.resolve(__dirname, "../../client/dist");
    const indexFile = path.join(clientDist, "index.html");

    if (fs.existsSync(indexFile)) {
      app.use(express.static(clientDist));
      app.get("/{*splat}", (_req, res) => {
        res.sendFile(indexFile);
      });
    } else {
      console.warn(`SERVE_CLIENT is enabled, but ${indexFile} does not exist. Run the client build first.`);
    }
  }

  app.use((_req, _res, next) => {
    next(new AppError(404, "NOT_FOUND", "The requested resource was not found."));
  });

  // Malformed JSON bodies from express.json().
  app.use((err: unknown, _req: Request, _res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
      next(new AppError(400, "INVALID_JSON", "The request body is not valid JSON."));
      return;
    }
    next(err);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
      return;
    }

    if (env.NODE_ENV !== "test") {
      console.error("Unhandled error:", err);
    }

    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong on our side. Please try again.",
      },
    });
  });

  return app;
}
