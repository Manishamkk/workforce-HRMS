import { Router } from "express";
import { db, workersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListWorkersQueryParams,
  CreateWorkerBody,
  GetWorkerParams,
  UpdateWorkerParams,
  UpdateWorkerBody,
  DeleteWorkerParams,
  ToggleWorkerStatusParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/workers", async (req, res) => {
  const query = ListWorkersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { activeOnly, designation } = query.data;
  let rows = await db.select().from(workersTable);
  if (activeOnly) rows = rows.filter((w) => w.activeStatus);
  if (designation) rows = rows.filter((w) => w.designation === designation);
  res.json(
    rows.map((w) => ({
      ...w,
      dailyWageRate: Number(w.dailyWageRate),
      createdAt: w.createdAt.toISOString(),
    }))
  );
});

router.post("/workers", async (req, res) => {
  const body = CreateWorkerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { name, phone, designation, dailyWageRate } = body.data;
  const [worker] = await db
    .insert(workersTable)
    .values({ name, phone, designation, dailyWageRate: String(dailyWageRate) })
    .returning();
  res.status(201).json({
    ...worker,
    dailyWageRate: Number(worker.dailyWageRate),
    createdAt: worker.createdAt.toISOString(),
  });
});

router.get("/workers/:id", async (req, res) => {
  const params = GetWorkerParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [worker] = await db
    .select()
    .from(workersTable)
    .where(eq(workersTable.id, params.data.id));
  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  res.json({
    ...worker,
    dailyWageRate: Number(worker.dailyWageRate),
    createdAt: worker.createdAt.toISOString(),
  });
});

router.put("/workers/:id", async (req, res) => {
  const params = UpdateWorkerParams.safeParse({ id: Number(req.params.id) });
  const body = UpdateWorkerBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (body.data.name !== undefined) updates.name = body.data.name;
  if (body.data.phone !== undefined) updates.phone = body.data.phone;
  if (body.data.designation !== undefined) updates.designation = body.data.designation;
  if (body.data.dailyWageRate !== undefined)
    updates.dailyWageRate = String(body.data.dailyWageRate);
  if (body.data.activeStatus !== undefined) updates.activeStatus = body.data.activeStatus;

  const [worker] = await db
    .update(workersTable)
    .set(updates)
    .where(eq(workersTable.id, params.data.id))
    .returning();
  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  res.json({
    ...worker,
    dailyWageRate: Number(worker.dailyWageRate),
    createdAt: worker.createdAt.toISOString(),
  });
});

router.delete("/workers/:id", async (req, res) => {
  const params = DeleteWorkerParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db
    .update(workersTable)
    .set({ activeStatus: false })
    .where(eq(workersTable.id, params.data.id));
  res.status(204).send();
});

router.patch("/workers/:id/toggle-status", async (req, res) => {
  const params = ToggleWorkerStatusParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [existing] = await db
    .select()
    .from(workersTable)
    .where(eq(workersTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }
  const [updated] = await db
    .update(workersTable)
    .set({ activeStatus: !existing.activeStatus })
    .where(eq(workersTable.id, params.data.id))
    .returning();
  res.json({
    ...updated,
    dailyWageRate: Number(updated.dailyWageRate),
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
