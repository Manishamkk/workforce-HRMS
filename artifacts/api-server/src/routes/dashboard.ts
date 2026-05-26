import { Router } from "express";
import { db, workersTable, sitesTable, attendanceLogsTable, overtimeEntriesTable } from "@workspace/db";
import { eq, and, gte, desc } from "drizzle-orm";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  const workers = await db.select().from(workersTable);
  const sites = await db.select().from(sitesTable);
  const activeAttendances = await db
    .select()
    .from(attendanceLogsTable)
    .where(eq(attendanceLogsTable.activeAttendance, true));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayAttendance = await db
    .select()
    .from(attendanceLogsTable)
    .where(gte(attendanceLogsTable.clockInTime, today));

  const pendingOvertime = await db
    .select()
    .from(overtimeEntriesTable)
    .where(eq(overtimeEntriesTable.settlementStatus, "PENDING"));

  const flagged = await db
    .select()
    .from(attendanceLogsTable)
    .where(eq(attendanceLogsTable.flaggedForReview, true));

  const pendingOvertimeAmount = pendingOvertime.reduce((sum, e) => sum + Number(e.amount), 0);

  res.json({
    totalWorkers: workers.length,
    activeWorkers: workers.filter((w) => w.activeStatus).length,
    totalSites: sites.length,
    activeSites: sites.filter((s) => s.activeStatus).length,
    currentlyClockedIn: activeAttendances.length,
    pendingOvertimeAmount: Math.round(pendingOvertimeAmount * 100) / 100,
    todayAttendanceCount: todayAttendance.length,
    flaggedCount: flagged.length,
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const query = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = query.success ? (query.data.limit ?? 10) : 10;

  const rows = await db
    .select({
      log: attendanceLogsTable,
      workerName: workersTable.name,
      siteName: sitesTable.siteName,
    })
    .from(attendanceLogsTable)
    .innerJoin(workersTable, eq(attendanceLogsTable.workerId, workersTable.id))
    .innerJoin(sitesTable, eq(attendanceLogsTable.siteId, sitesTable.id))
    .orderBy(desc(attendanceLogsTable.clockInTime))
    .limit(limit);

  res.json(
    rows.map(({ log, workerName, siteName }) => ({
      ...log,
      workerName,
      siteName,
      clockInTime: log.clockInTime.toISOString(),
      clockOutTime: log.clockOutTime?.toISOString() ?? null,
      totalHoursWorked: log.totalHoursWorked ? Number(log.totalHoursWorked) : null,
      overtimeHours: log.overtimeHours ? Number(log.overtimeHours) : null,
    }))
  );
});

router.get("/dashboard/designation-breakdown", async (req, res) => {
  const workers = await db.select().from(workersTable).where(eq(workersTable.activeStatus, true));
  const breakdown: Record<string, number> = {};
  for (const w of workers) {
    breakdown[w.designation] = (breakdown[w.designation] ?? 0) + 1;
  }
  res.json(Object.entries(breakdown).map(([designation, count]) => ({ designation, count })));
});

export default router;
