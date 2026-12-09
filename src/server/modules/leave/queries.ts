import "server-only"
import { and, asc, desc, eq, gte, inArray, lte, ne, or, sql, sum } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import type { LeaveCalendar } from "@/lib/leave-days"
import { type CurrentUser, can } from "@/server/auth/session"
import { db } from "@/server/db"
import { holidays, leaveAdjustments, leaveRequests, leaveTypes, memberProfiles, users } from "@/server/db/schema"
import { internalUser } from "@/server/modules/roles/queries"
import { getSettings } from "@/server/modules/settings/queries"

export async function leaveCalendar(from: string, to: string): Promise<LeaveCalendar> {
  const [settings, rows] = await Promise.all([
    getSettings("leave"),
    db
      .select({ date: holidays.date, name: holidays.name })
      .from(holidays)
      .where(and(gte(holidays.date, from), lte(holidays.date, to))),
  ])
  return { workDays: settings.workDays, holidays: new Map(rows.map((row) => [row.date, row.name])) }
}

export async function listLeaveTypes({ activeOnly = false } = {}) {
  return db
    .select()
    .from(leaveTypes)
    .where(activeOnly ? eq(leaveTypes.isActive, true) : undefined)
    .orderBy(asc(leaveTypes.name))
}

export type LeaveTypeRow = Awaited<ReturnType<typeof listLeaveTypes>>[number]

export async function listHolidays(year: number) {
  return db
    .select({ id: holidays.id, date: holidays.date, name: holidays.name })
    .from(holidays)
    .where(and(gte(holidays.date, `${year}-01-01`), lte(holidays.date, `${year}-12-31`)))
    .orderBy(asc(holidays.date))
}

export type HolidayRow = Awaited<ReturnType<typeof listHolidays>>[number]

export interface LeaveBalance {
  leaveTypeId: string
  name: string
  isPaid: boolean
  allowance: number | null
  adjusted: number
  taken: number
  pending: number
  available: number | null
}

/*
 * A balance is the yearly allowance plus any adjustments (including days
 * carried forward), less approved and pending requests, so the same days
 * cannot be requested twice while a request waits for approval.
 */
export async function leaveBalances(userId: string, year: number, leaveTypeId?: string): Promise<LeaveBalance[]> {
  const from = `${year}-01-01`
  const to = `${year}-12-31`
  const [types, adjustments, requests] = await Promise.all([
    db
      .select({ id: leaveTypes.id, name: leaveTypes.name, isPaid: leaveTypes.isPaid, isActive: leaveTypes.isActive, annualDays: leaveTypes.annualDays })
      .from(leaveTypes)
      .where(leaveTypeId ? eq(leaveTypes.id, leaveTypeId) : undefined)
      .orderBy(asc(leaveTypes.name)),
    db
      .select({ leaveTypeId: leaveAdjustments.leaveTypeId, days: sum(leaveAdjustments.days).mapWith(Number) })
      .from(leaveAdjustments)
      .where(and(eq(leaveAdjustments.userId, userId), eq(leaveAdjustments.year, year)))
      .groupBy(leaveAdjustments.leaveTypeId),
    db
      .select({ leaveTypeId: leaveRequests.leaveTypeId, status: leaveRequests.status, days: sum(leaveRequests.days).mapWith(Number) })
      .from(leaveRequests)
      .where(
        and(eq(leaveRequests.userId, userId), inArray(leaveRequests.status, ["approved", "pending"]), gte(leaveRequests.startDate, from), lte(leaveRequests.startDate, to)),
      )
      .groupBy(leaveRequests.leaveTypeId, leaveRequests.status),
  ])

  const adjustedBy = new Map(adjustments.map((row) => [row.leaveTypeId, row.days]))
  const usedBy = (typeId: string, status: "approved" | "pending") => requests.find((row) => row.leaveTypeId === typeId && row.status === status)?.days ?? 0

  return types
    .map((type) => {
      const adjusted = adjustedBy.get(type.id) ?? 0
      const taken = usedBy(type.id, "approved")
      const pending = usedBy(type.id, "pending")
      return {
        leaveTypeId: type.id,
        name: type.name,
        isPaid: type.isPaid,
        isActive: type.isActive,
        allowance: type.annualDays,
        adjusted,
        taken,
        pending,
        available: type.annualDays === null ? null : type.annualDays + adjusted - taken - pending,
      }
    })
    .filter((balance) => balance.isActive || balance.taken + balance.pending + balance.adjusted !== 0)
    .map(({ isActive: _isActive, ...balance }) => balance)
}

const requester = alias(users, "requester")
const decider = alias(users, "decider")

const requestColumns = {
  id: leaveRequests.id,
  userId: leaveRequests.userId,
  userName: requester.name,
  leaveTypeId: leaveRequests.leaveTypeId,
  leaveType: leaveTypes.name,
  startDate: leaveRequests.startDate,
  endDate: leaveRequests.endDate,
  dayPart: leaveRequests.dayPart,
  days: leaveRequests.days,
  reason: leaveRequests.reason,
  status: leaveRequests.status,
  decidedBy: decider.name,
  decidedAt: leaveRequests.decidedAt,
  decisionNote: leaveRequests.decisionNote,
  createdAt: leaveRequests.createdAt,
}

function requestQuery() {
  return db
    .select(requestColumns)
    .from(leaveRequests)
    .innerJoin(requester, eq(requester.id, leaveRequests.userId))
    .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
    .leftJoin(decider, eq(decider.id, leaveRequests.decidedById))
}

export type LeaveRequestRow = Awaited<ReturnType<typeof requestQuery>>[number]

export async function leaveRequestsFor(userId: string, year: number) {
  return requestQuery()
    .where(and(eq(leaveRequests.userId, userId), gte(leaveRequests.startDate, `${year}-01-01`), lte(leaveRequests.startDate, `${year}-12-31`)))
    .orderBy(desc(leaveRequests.startDate), desc(leaveRequests.createdAt))
}

/*
 * A request is decided by the requester's reporting manager. People who can
 * manage leave see every pending request, which also covers anyone who has
 * no manager or whose manager has left.
 */
function decidableBy(user: CurrentUser) {
  const reportsToUser = inArray(leaveRequests.userId, db.select({ id: memberProfiles.userId }).from(memberProfiles).where(eq(memberProfiles.managerId, user.id)))
  return and(ne(leaveRequests.userId, user.id), can(user, "leave:manage") ? undefined : reportsToUser)
}

export async function pendingApprovals(user: CurrentUser) {
  return requestQuery()
    .where(and(eq(leaveRequests.status, "pending"), decidableBy(user)))
    .orderBy(asc(leaveRequests.startDate))
}

export async function pendingApprovalCount(user: CurrentUser): Promise<number> {
  const [row] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(leaveRequests)
    .where(and(eq(leaveRequests.status, "pending"), decidableBy(user)))
  return row?.value ?? 0
}

export async function canApproveLeave(user: CurrentUser): Promise<boolean> {
  if (can(user, "leave:manage")) return true
  const [row] = await db.select({ userId: memberProfiles.userId }).from(memberProfiles).where(eq(memberProfiles.managerId, user.id)).limit(1)
  return Boolean(row)
}

export async function leaveRequestForDecision(requestId: string) {
  const [row] = await db
    .select({
      id: leaveRequests.id,
      userId: leaveRequests.userId,
      leaveTypeId: leaveRequests.leaveTypeId,
      leaveType: leaveTypes.name,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      days: leaveRequests.days,
      status: leaveRequests.status,
      managerId: memberProfiles.managerId,
    })
    .from(leaveRequests)
    .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
    .leftJoin(memberProfiles, eq(memberProfiles.userId, leaveRequests.userId))
    .where(eq(leaveRequests.id, requestId))
    .limit(1)
  return row ?? null
}

export async function approvedLeaveBetween(from: string, to: string, userIds?: string[]) {
  return db
    .select({
      userId: leaveRequests.userId,
      userName: users.name,
      leaveType: leaveTypes.name,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      dayPart: leaveRequests.dayPart,
    })
    .from(leaveRequests)
    .innerJoin(users, eq(users.id, leaveRequests.userId))
    .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
    .where(
      and(
        eq(leaveRequests.status, "approved"),
        lte(leaveRequests.startDate, to),
        gte(leaveRequests.endDate, from),
        eq(users.status, "active"),
        internalUser,
        userIds ? inArray(leaveRequests.userId, userIds) : undefined,
      ),
    )
    .orderBy(asc(leaveRequests.startDate), asc(users.name))
}

export type ApprovedLeaveRow = Awaited<ReturnType<typeof approvedLeaveBetween>>[number]

export async function overlappingRequest(userId: string, startDate: string, endDate: string) {
  const [row] = await db
    .select({ id: leaveRequests.id })
    .from(leaveRequests)
    .where(
      and(
        eq(leaveRequests.userId, userId),
        or(eq(leaveRequests.status, "pending"), eq(leaveRequests.status, "approved")),
        lte(leaveRequests.startDate, endDate),
        gte(leaveRequests.endDate, startDate),
      ),
    )
    .limit(1)
  return row ?? null
}
