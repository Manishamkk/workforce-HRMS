import { Router } from "express";
import { db, sitesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListSitesQueryParams,
  CreateSiteBody,
  GetSiteParams,
  UpdateSiteParams,
  UpdateSiteBody,
  DeleteSiteParams,
  ToggleSiteStatusParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/sites", async (req, res) => {
  const query = ListSitesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  let rows = await db.select().from(sitesTable);
  if (query.data.activeOnly) rows = rows.filter((s) => s.activeStatus);
  res.json(rows);
});

router.post("/sites", async (req, res) => {
  const body = CreateSiteBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [site] = await db.insert(sitesTable).values(body.data).returning();
  res.status(201).json(site);
});

router.get("/sites/:id", async (req, res) => {
  const params = GetSiteParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, params.data.id));
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.json(site);
});

router.put("/sites/:id", async (req, res) => {
  const params = UpdateSiteParams.safeParse({ id: Number(req.params.id) });
  const body = UpdateSiteBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (body.data.siteName !== undefined) updates.siteName = body.data.siteName;
  if (body.data.location !== undefined) updates.location = body.data.location;
  if (body.data.activeStatus !== undefined) updates.activeStatus = body.data.activeStatus;

  const [site] = await db
    .update(sitesTable)
    .set(updates)
    .where(eq(sitesTable.id, params.data.id))
    .returning();
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.json(site);
});

router.delete("/sites/:id", async (req, res) => {
  const params = DeleteSiteParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.update(sitesTable).set({ activeStatus: false }).where(eq(sitesTable.id, params.data.id));
  res.status(204).send();
});

router.patch("/sites/:id/toggle-status", async (req, res) => {
  const params = ToggleSiteStatusParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [existing] = await db.select().from(sitesTable).where(eq(sitesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  const [updated] = await db
    .update(sitesTable)
    .set({ activeStatus: !existing.activeStatus })
    .where(eq(sitesTable.id, params.data.id))
    .returning();
  res.json(updated);
});

export default router;
