import { mysqlTable, int, varchar, boolean } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sitesTable = mysqlTable("sites", {
  id: int("id").autoincrement().primaryKey(),
  siteName: varchar("site_name", { length: 255 }).notNull(),
  location: varchar("location", { length: 500 }).notNull(),
  activeStatus: boolean("active_status").notNull().default(true),
});

export const insertSiteSchema = createInsertSchema(sitesTable).omit({ id: true });
export type InsertSite = z.infer<typeof insertSiteSchema>;
export type Site = typeof sitesTable.$inferSelect;
