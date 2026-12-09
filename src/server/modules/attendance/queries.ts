import "server-only"
import { and, asc, eq, gte, inArray, lte, min } from "drizzle-orm"
import { type AttendanceDay, type AttendanceSummary, buildAttendanceMonth, monthRange } from "@/lib/attendance"
import { todayIso } from "@/lib/dates"
import { db } from "@/server/db"
import { attendance, memberProfiles, users } from "@/server/db/schema"
import { approvedLeaveBetween, leaveCalendar } from "@/server/modules/leave/queries"
import { internalUser } from "@/server/modules/roles/queries"

export async function todayAttendance(userId: string) {
  const [row] = await db
    .select({ checkInAt: attendance.checkInAt, checkOutAt: attendance.checkOutAt })
    .from(attendance)
    .where(and(eq(attendance.userId, userId), eq(attendance.workDate, todayIso())))
    .limit(1)
  return row ?? null
}

export interface PersonAttendance {
  userId: string
  name: string
  days: AttendanceDay[]
  summary: AttendanceSummary
}

/*
 * Loads a month for one person or the whole team with a fixed number of
 * queries; each person's days are then built in memory from the shared
 * calendar. Absences are only counted from the first day anyone checked in,
 * so days before the company started using attendance never show as absent.
 */
export async function attendanceForMonth(month: string, userIds?: string[]): Promise<PersonAttendance[]> {
  const { from, to } = monthRange(month)
  const people = await db
    .select({ id: users.id, name: users.name, createdAt: users.createdAt, joinedOn: memberProfiles.joinedOn })
    .from(users)
    .leftJoin(memberProfiles, eq(memberProfiles.userId, users.id))
    .where(and(internalUser, userIds ? inArray(users.id, userIds) : eq(users.status, "active")))
    .orderBy(asc(users.name))
  if (people.length === 0) return []

  const ids = people.map((person) => person.id)
  const [calendar, records, leave, [tracking]] = await Promise.all([
    leaveCalendar(from, to),
    db
      .select({ userId: attendance.userId, workDate: attendance.workDate, checkInAt: attendance.checkInAt, checkOutAt: attendance.checkOutAt })
      .from(attendance)
      .where(and(inArray(attendance.userId, ids), gte(attendance.workDate, from), lte(attendance.workDate, to))),
    approvedLeaveBetween(from, to, ids),
    db.select({ since: min(attendance.workDate) }).from(attendance),
  ])

  const today = todayIso()
  return people.map((person) => {
    const joined = person.joinedOn ?? person.createdAt.toISOString().slice(0, 10)
    const trackedFrom = tracking?.since ?? today
    const since = joined > trackedFrom ? joined : trackedFrom
    const built = buildAttendanceMonth({
      month,
      today,
      since,
      calendar,
      records: records.filter((record) => record.userId === person.id),
      leave: leave.filter((span) => span.userId === person.id),
    })
    return { userId: person.id, name: person.name, ...built }
  })
}
