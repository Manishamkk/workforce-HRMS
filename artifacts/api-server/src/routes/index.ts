import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workersRouter from "./workers";
import sitesRouter from "./sites";
import attendanceRouter from "./attendance";
import overtimeRouter from "./overtime";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workersRouter);
router.use(sitesRouter);
router.use(attendanceRouter);
router.use(overtimeRouter);
router.use(dashboardRouter);

export default router;
