import { Router } from "express";
import { db, workersTable, overtimeEntriesTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import {
  GetOvertimeSummaryParams,
  ListOvertimeEntriesQueryParams,
  SettleOvertimeParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/overtime/summary/:workerId/:month", async (req, res) => {
  const params = GetOvertimeSummaryParams.safeParse({
    workerId: Number(req.params.workerId),
    month: req.params.month,
  });
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const { workerId, month } = params.data;

  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, workerId));
  if (!worker) { res.status(404).json({ error: "Worker not found" }); return; }

  const startDate = `${month}-01`;
  const endParts = month.split("-");
  const endYear = Number(endParts[0]);
  const endMonth = Number(endParts[1]);
  const nextMonth = endMonth === 12 ? `${endYear + 1}-01-01` : `${endYear}-${String(endMonth + 1).padStart(2, "0")}-01`;

  const entries = await db
    .select()
    .from(overtimeEntriesTable)
    .where(
      and(
        eq(overtimeEntriesTable.workerId, workerId),
        gte(overtimeEntriesTable.overtimeDate, startDate),
        lte(overtimeEntriesTable.overtimeDate, nextMonth)
      )
    );

  const totalOvertimeHours = entries.reduce((sum, e) => sum + Number(e.overtimeHours), 0);
  const totalOvertimeAmount = entries.reduce((sum, e) => sum + Number(e.amount), 0);
  const pendingEntries = entries.filter((e) => e.settlementStatus === "PENDING").length;
  const settledEntries = entries.filter((e) => e.settlementStatus === "SETTLED").length;

  res.json({
    workerId,
    workerName: worker.name,
    month,
    totalOvertimeHours: Math.round(totalOvertimeHours * 100) / 100,
    totalOvertimeAmount: Math.round(totalOvertimeAmount * 100) / 100,
    remainingCapHours: Math.max(0, 60 - totalOvertimeHours),
    pendingEntries,
    settledEntries,
  });
});

router.get("/overtime/list", async (req, res) => {
  const query = ListOvertimeEntriesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { workerId, status, month } = query.data;

  const rows = await db
    .select({
      entry: overtimeEntriesTable,
      workerName: workersTable.name,
    })
    .from(overtimeEntriesTable)
    .innerJoin(workersTable, eq(overtimeEntriesTable.workerId, workersTable.id));

  let filtered = rows;
  if (workerId) filtered = filtered.filter((r) => r.entry.workerId === workerId);
  if (status) filtered = filtered.filter((r) => r.entry.settlementStatus === status);
  if (month) filtered = filtered.filter((r) => r.entry.overtimeDate.startsWith(month));

  res.json(
    filtered.map(({ entry, workerName }) => ({
      id: entry.id,
      workerId: entry.workerId,
      workerName,
      attendanceLogId: entry.attendanceLogId,
      overtimeDate: entry.overtimeDate,
      overtimeHours: Number(entry.overtimeHours),
      overtimeRateApplied: Number(entry.overtimeRateApplied),
      amount: Number(entry.amount),
      settlementStatus: entry.settlementStatus,
    }))
  );
});

router.post("/overtime/settle/:workerId/:month", async (req, res) => {
  const params = SettleOvertimeParams.safeParse({
    workerId: Number(req.params.workerId),
    month: req.params.month,
  });
  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const { workerId, month } = params.data;

  const [worker] = await db.select().from(workersTable).where(eq(workersTable.id, workerId));
  if (!worker) { res.status(404).json({ error: "Worker not found" }); return; }

  const startDate = `${month}-01`;
  const endParts = month.split("-");
  const endYear = Number(endParts[0]);
  const endMonth = Number(endParts[1]);
  const nextMonth = endMonth === 12 ? `${endYear + 1}-01-01` : `${endYear}-${String(endMonth + 1).padStart(2, "0")}-01`;

  const pending = await db
    .select()
    .from(overtimeEntriesTable)
    .where(
      and(
        eq(overtimeEntriesTable.workerId, workerId),
        eq(overtimeEntriesTable.settlementStatus, "PENDING"),
        gte(overtimeEntriesTable.overtimeDate, startDate),
        lte(overtimeEntriesTable.overtimeDate, nextMonth)
      )
    );

  if (pending.length === 0) {
    res.json({
      workerId,
      workerName: worker.name,
      month,
      settledEntries: 0,
      totalAmountSettled: 0,
      status: "NO_PENDING",
    });
    return;
  }

  const ids = pending.map((e) => e.id);
  for (const id of ids) {
    await db
      .update(overtimeEntriesTable)
      .set({ settlementStatus: "SETTLED" })
      .where(eq(overtimeEntriesTable.id, id));
  }

  const totalAmountSettled = pending.reduce((sum, e) => sum + Number(e.amount), 0);

  res.json({
    workerId,
    workerName: worker.name,
    month,
    settledEntries: pending.length,
    totalAmountSettled: Math.round(totalAmountSettled * 100) / 100,
    status: "SETTLED",
  });
});

export default router;
