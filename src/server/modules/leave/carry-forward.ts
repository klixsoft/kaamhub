import "server-only"
import { and, eq, gt, gte, inArray, isNotNull, lt, lte, sum } from "drizzle-orm"
import { db } from "@/server/db"
import { leaveAdjustments, leaveRequests, leaveTypes, users } from "@/server/db/schema"
import { internalUser } from "@/server/modules/roles/queries"

/*
 * Unused days are carried into the new year once, as an adjustment row, so a
 * balance never has to be recalculated from earlier years. Only leave types
 * and people that existed for the whole of last year are considered, because
 * a type added mid-year has no history to carry from.
 */
export async function carryForwardLeave(year: number): Promise<number> {
  const yearStart = `${year}-01-01`
  const previous = year - 1
  const [types, people] = await Promise.all([
    db
      .select({ id: leaveTypes.id, annualDays: leaveTypes.annualDays, limit: leaveTypes.carryForwardDays })
      .from(leaveTypes)
      .where(and(gt(leaveTypes.carryForwardDays, 0), isNotNull(leaveTypes.annualDays), lt(leaveTypes.createdAt, new Date(`${previous}-01-01T00:00:00Z`)))),
    db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.status, "active"), internalUser, lt(users.createdAt, new Date(`${yearStart}T00:00:00Z`)))),
  ])
  if (types.length === 0 || people.length === 0) return 0

  const typeIds = types.map((type) => type.id)
  const [adjustments, taken] = await Promise.all([
    db
      .select({ userId: leaveAdjustments.userId, leaveTypeId: leaveAdjustments.leaveTypeId, days: sum(leaveAdjustments.days).mapWith(Number) })
      .from(leaveAdjustments)
      .where(and(eq(leaveAdjustments.year, previous), inArray(leaveAdjustments.leaveTypeId, typeIds)))
      .groupBy(leaveAdjustments.userId, leaveAdjustments.leaveTypeId),
    db
      .select({ userId: leaveRequests.userId, leaveTypeId: leaveRequests.leaveTypeId, days: sum(leaveRequests.days).mapWith(Number) })
      .from(leaveRequests)
      .where(
        and(
          eq(leaveRequests.status, "approved"),
          inArray(leaveRequests.leaveTypeId, typeIds),
          gte(leaveRequests.startDate, `${previous}-01-01`),
          lte(leaveRequests.startDate, `${previous}-12-31`),
        ),
      )
      .groupBy(leaveRequests.userId, leaveRequests.leaveTypeId),
  ])

  const key = (userId: string, leaveTypeId: string) => `${userId}:${leaveTypeId}`
  const adjustedBy = new Map(adjustments.map((row) => [key(row.userId, row.leaveTypeId), row.days]))
  const takenBy = new Map(taken.map((row) => [key(row.userId, row.leaveTypeId), row.days]))

  const rows = people.flatMap((person) =>
    types.flatMap((type) => {
      const remaining = (type.annualDays ?? 0) + (adjustedBy.get(key(person.id, type.id)) ?? 0) - (takenBy.get(key(person.id, type.id)) ?? 0)
      const days = Math.min(type.limit, Math.max(0, remaining))
      return days > 0 ? [{ userId: person.id, leaveTypeId: type.id, year, days, reason: `Carried forward from ${previous}`, isCarryForward: true }] : []
    }),
  )
  if (rows.length === 0) return 0

  const inserted = await db.insert(leaveAdjustments).values(rows).onConflictDoNothing().returning({ id: leaveAdjustments.id })
  return inserted.length
}
