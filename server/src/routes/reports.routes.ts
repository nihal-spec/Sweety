import { Router } from "express";
import * as reportsController from "../controllers/reports.controller";
import { requireAuth } from "../middleware/auth";
import { validateQuery } from "../middleware/validate";
import { reportQuerySchema } from "../validation/reports.schema";

const router = Router();

router.use(requireAuth);

router.get("/daily", validateQuery(reportQuerySchema), reportsController.dailyReport);
router.get("/month-to-date", validateQuery(reportQuerySchema), reportsController.monthToDateReport);
router.get("/monthly", validateQuery(reportQuerySchema), reportsController.monthlyReport);

export default router;
