import { Router } from "express";
import { db, workersTable, sitesTable, attendanceLogsTable, overtimeEntriesTable } from "@workspace/db";
import { eq, and, gte, lte, desc, isNull, isNotNull } from "drizzle-orm";
import {
  ClockInBody,
  ClockOutBody,
  GetAttendanceLogsQueryParams,
} from "@workspace/api-zod";

const OVERTIME_THRESHOLD_HOURS = 8;
const OVERTIME_RATE_MULTIPLIER = 1.5;

const router = Router();

router.post("/attendance/clock-in", async (req, res) => {
  const body = ClockInBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { workerId, siteId } = body.data;

  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, workerId));
  if (!worker) { res.status(404).json({ error: "Worker not found" }); return; }
  if (!worker.activeStatus) { res.status(400).json({ error: "Worker is inactive" }); return; }

  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, siteId));
  if (!site) { res.status(404).json({ error: "Site not found" }); return; }
  if (!site.activeStatus) { res.status(400).json({ error: "Site is inactive" }); return; }

  const existing = await db
    .select()
    .from(attendanceLogsTable)
    .where(and(eq(attendanceLogsTable.workerId, workerId), eq(attendanceLogsTable.activeAttendance, true)));
  if (existing.length > 0) {
    res.status(400).json({ error: "Worker is already clocked in" });
    return;
  }

  const [log] = await db
    .insert(attendanceLogsTable)
    .values({ workerId, siteId, clockInTime: new Date(), activeAttendance: true })
    .returning();

  res.json({
    ...log,
    workerName: worker.name,
    siteName: site.siteName,
    clockInTime: log.clockInTime.toISOString(),
    clockOutTime: null,
    totalHoursWorked: null,
    overtimeHours: null,
  });
});

router.post("/attendance/clock-out", async (req, res) => {
  const body = ClockOutBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { workerId } = body.data;

  const [activeLog] = await db
    .select()
    .from(attendanceLogsTable)
    .where(and(eq(attendanceLogsTable.workerId, workerId), eq(attendanceLogsTable.activeAttendance, true)));
  if (!activeLog) {
    res.status(400).json({ error: "Worker is not clocked in" });
    return;
  }

  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, workerId));
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, activeLog.siteId));

  const clockOutTime = new Date();
  const hoursWorked = (clockOutTime.getTime() - activeLog.clockInTime.getTime()) / (1000 * 60 * 60);
  const overtimeHours = Math.max(0, hoursWorked - OVERTIME_THRESHOLD_HOURS);
  const flagged = hoursWorked > 16;

  const [updated] = await db
    .update(attendanceLogsTable)
    .set({
      clockOutTime,
      totalHoursWorked: String(Math.round(hoursWorked * 100) / 100),
      overtimeHours: String(Math.round(overtimeHours * 100) / 100),
      flaggedForReview: flagged,
      activeAttendance: false,
    })
    .where(eq(attendanceLogsTable.id, activeLog.id))
    .returning();

  if (overtimeHours > 0 && worker) {
    const dailyRate = Number(worker.dailyWageRate);
    const hourlyRate = dailyRate / 8;
    const overtimeRate = hourlyRate * OVERTIME_RATE_MULTIPLIER;
    const amount = Math.round(overtimeHours * overtimeRate * 100) / 100;
    await db.insert(overtimeEntriesTable).values({
      workerId,
      attendanceLogId: activeLog.id,
      overtimeDate: clockOutTime.toISOString().split("T")[0],
      overtimeHours: String(Math.round(overtimeHours * 100) / 100),
      overtimeRateApplied: String(Math.round(overtimeRate * 100) / 100),
      amount: String(amount),
      settlementStatus: "PENDING",
    });
  }

  res.json({
    ...updated,
    workerName: worker?.name ?? "",
    siteName: site?.siteName ?? "",
    clockInTime: updated.clockInTime.toISOString(),
    clockOutTime: updated.clockOutTime?.toISOString() ?? null,
    totalHoursWorked: updated.totalHoursWorked ? Number(updated.totalHoursWorked) : null,
    overtimeHours: updated.overtimeHours ? Number(updated.overtimeHours) : null,
  });
});

router.get("/attendance/active", async (req, res) => {
  const rows = await db
    .select({
      log: attendanceLogsTable,
      workerName: workersTable.name,
      siteName: sitesTable.siteName,
    })
    .from(attendanceLogsTable)
    .innerJoin(workersTable, eq(attendanceLogsTable.workerId, workersTable.id))
    .innerJoin(sitesTable, eq(attendanceLogsTable.siteId, sitesTable.id))
    .where(eq(attendanceLogsTable.activeAttendance, true));

  res.json(
    rows.map(({ log, workerName, siteName }) => ({
      ...log,
      workerName,
      siteName,
      clockInTime: log.clockInTime.toISOString(),
      clockOutTime: null,
      totalHoursWorked: null,
      overtimeHours: null,
    }))
  );
});

router.get("/attendance/log", async (req, res) => {
  const query = GetAttendanceLogsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { workerId, siteId, from, to, page = 0, size = 20 } = query.data;

  const conditions = [];
  if (workerId) conditions.push(eq(attendanceLogsTable.workerId, workerId));
  if (siteId) conditions.push(eq(attendanceLogsTable.siteId, siteId));
  if (from) conditions.push(gte(attendanceLogsTable.clockInTime, new Date(from)));
  if (to) {
    const toDate = new Date(to);
    toDate.setDate(toDate.getDate() + 1);
    conditions.push(lte(attendanceLogsTable.clockInTime, toDate));
  }

  const allRows = await db
    .select({
      log: attendanceLogsTable,
      workerName: workersTable.name,
      siteName: sitesTable.siteName,
    })
    .from(attendanceLogsTable)
    .innerJoin(workersTable, eq(attendanceLogsTable.workerId, workersTable.id))
    .innerJoin(sitesTable, eq(attendanceLogsTable.siteId, sitesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(attendanceLogsTable.clockInTime));

  const totalElements = allRows.length;
  const totalPages = Math.ceil(totalElements / size);
  const content = allRows.slice(page * size, page * size + size).map(({ log, workerName, siteName }) => ({
    ...log,
    workerName,
    siteName,
    clockInTime: log.clockInTime.toISOString(),
    clockOutTime: log.clockOutTime?.toISOString() ?? null,
    totalHoursWorked: log.totalHoursWorked ? Number(log.totalHoursWorked) : null,
    overtimeHours: log.overtimeHours ? Number(log.overtimeHours) : null,
  }));

  res.json({ content, totalElements, totalPages, page, size });
});

export default router;
