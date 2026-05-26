import { mysqlTable, int, date, decimal, mysqlEnum, unique } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workersTable } from "./workers";
import { attendanceLogsTable } from "./attendance";

export const overtimeEntriesTable = mysqlTable("overtime_entries", {
  id: int("id").autoincrement().primaryKey(),
  workerId: int("worker_id").notNull().references(() => workersTable.id),
  attendanceLogId: int("attendance_log_id").notNull().references(() => attendanceLogsTable.id).unique(),
  overtimeDate: date("overtime_date").notNull(),
  overtimeHours: decimal("overtime_hours", { precision: 5, scale: 2 }).notNull(),
  overtimeRateApplied: decimal("overtime_rate_applied", { precision: 10, scale: 2 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  settlementStatus: mysqlEnum("settlement_status", ["PENDING", "SETTLED"]).notNull().default("PENDING"),
});

export const insertOvertimeSchema = createInsertSchema(overtimeEntriesTable).omit({ id: true });
export type InsertOvertime = z.infer<typeof insertOvertimeSchema>;
export type OvertimeEntry = typeof overtimeEntriesTable.$inferSelect;
