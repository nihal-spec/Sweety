import { Router } from "express";
import authRoutes from "./auth.routes";
import readingsRoutes from "./readings.routes";
import reportsRoutes from "./reports.routes";

const apiRouter = Router();

apiRouter.use("/auth", authRoutes);
apiRouter.use("/readings", readingsRoutes);
apiRouter.use("/reports", reportsRoutes);

export default apiRouter;
