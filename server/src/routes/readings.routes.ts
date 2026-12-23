import { Router } from "express";
import * as readingsController from "../controllers/readings.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody, validateParams, validateQuery } from "../middleware/validate";
import {
  createReadingSchema,
  listReadingsQuerySchema,
  readingIdParamsSchema,
  updateReadingSchema,
} from "../validation/readings.schema";

const router = Router();

// Every reading endpoint requires a valid token. Handlers take the user ID from
// req.user only and never from the request body or query.
router.use(requireAuth);

router.get("/", validateQuery(listReadingsQuerySchema), readingsController.listReadings);
router.post("/", validateBody(createReadingSchema), readingsController.createReading);
router.get("/:id", validateParams(readingIdParamsSchema), readingsController.getReading);
router.put(
  "/:id",
  validateParams(readingIdParamsSchema),
  validateBody(updateReadingSchema),
  readingsController.updateReading,
);
router.delete("/:id", validateParams(readingIdParamsSchema), readingsController.deleteReading);

export default router;
