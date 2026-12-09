import { sql } from "drizzle-orm"
import { boolean, check, date, index, integer, numeric, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core"
import { users } from "./auth"
import { leaveDayPartEnum, leaveStatusEnum } from "./enums"
import { id, timestamps } from "./helpers"

const days = (name: string) => numeric(name, { precision: 5, scale: 1, mode: "number" })

export const leaveTypes = pgTable("leave_type", {
  id: id(),
  name: text("name").notNull().unique(),
  annualDays: days("annual_days"),
  carryForwardDays: days("carry_forward_days").notNull().default(0),
  isPaid: boolean("is_paid").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
})

export const holidays = pgTable("holiday", {
  id: id(),
  date: date("date").notNull().unique(),
  name: text("name").notNull(),
  ...timestamps,
})

export const leaveRequests = pgTable(
  "leave_request",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    leaveTypeId: uuid("leave_type_id")
      .notNull()
      .references(() => leaveTypes.id, { onDelete: "restrict" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    dayPart: leaveDayPartEnum("day_part").notNull().default("full"),
    days: days("days").notNull(),
    reason: text("reason"),
    status: leaveStatusEnum("status").notNull().default("pending"),
    decidedById: text("decided_by_id").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    ...timestamps,
  },
  (table) => [
    index("leave_request_user_idx").on(table.userId, table.startDate),
    index("leave_request_status_idx").on(table.status),
    index("leave_request_dates_idx").on(table.startDate, table.endDate),
    check("leave_request_dates_check", sql`${table.endDate} >= ${table.startDate}`),
  ],
)

export const leaveAdjustments = pgTable(
  "leave_adjustment",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    leaveTypeId: uuid("leave_type_id")
      .notNull()
      .references(() => leaveTypes.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    days: days("days").notNull(),
    reason: text("reason").notNull(),
    isCarryForward: boolean("is_carry_forward").notNull().default(false),
    createdById: text("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("leave_adjustment_user_idx").on(table.userId, table.year),
    uniqueIndex("leave_adjustment_carry_forward_idx").on(table.userId, table.leaveTypeId, table.year).where(sql`${table.isCarryForward}`),
  ],
)

export const attendance = pgTable(
  "attendance",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workDate: date("work_date").notNull(),
    checkInAt: timestamp("check_in_at", { withTimezone: true }).notNull(),
    checkOutAt: timestamp("check_out_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex("attendance_user_date_idx").on(table.userId, table.workDate), index("attendance_date_idx").on(table.workDate)],
)
