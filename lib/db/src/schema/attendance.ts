import { mysqlTable, int, timestamp, decimal, boolean } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workersTable } from "./workers";
import { sitesTable } from "./sites";

export const attendanceLogsTable = mysqlTable("attendance_logs", {
  id: int("id").autoincrement().primaryKey(),
  workerId: int("worker_id").notNull().references(() => workersTable.id),
  siteId: int("site_id").notNull().references(() => sitesTable.id),
  clockInTime: timestamp("clock_in_time").notNull().defaultNow(),
  clockOutTime: timestamp("clock_out_time"),
  totalHoursWorked: decimal("total_hours_worked", { precision: 5, scale: 2 }),
  overtimeHours: decimal("overtime_hours", { precision: 5, scale: 2 }).default("0"),
  flaggedForReview: boolean("flagged_for_review").notNull().default(false),
  activeAttendance: boolean("active_attendance").notNull().default(true),
});

export const insertAttendanceSchema = createInsertSchema(attendanceLogsTable).omit({ id: true });
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type AttendanceLog = typeof attendanceLogsTable.$inferSelect;
