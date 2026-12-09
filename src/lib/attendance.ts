import type { LeaveDayPart } from "@/config/leave"
import { addMonths, daysBetween, shiftDate } from "./dates"
import { isWorkingDay, type LeaveCalendar } from "./leave-days"

export const ATTENDANCE_DAY_STATUSES = ["present", "leave", "holiday", "day_off", "absent", "upcoming", "not_tracked"] as const
export type AttendanceDayStatus = (typeof ATTENDANCE_DAY_STATUSES)[number]

export interface AttendanceRecord {
  workDate: string
  checkInAt: Date
  checkOutAt: Date | null
}

export interface LeaveSpan {
  startDate: string
  endDate: string
  dayPart: LeaveDayPart
  leaveType: string
}

export interface AttendanceDay {
  date: string
  status: AttendanceDayStatus
  checkInAt: Date | null
  checkOutAt: Date | null
  minutes: number
  leaveType: string | null
  leaveDays: number
  holiday: string | null
}

export interface AttendanceSummary {
  presentDays: number
  workedMinutes: number
  leaveDays: number
  absentDays: number
}

export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`
  return { from, to: shiftDate(addMonths(from, 1), -1) }
}

export function workedMinutes(record: Pick<AttendanceRecord, "checkInAt" | "checkOutAt">): number {
  if (!record.checkOutAt) return 0
  return Math.max(0, Math.round((record.checkOutAt.getTime() - record.checkInAt.getTime()) / 60000))
}

function dayStatus(date: string, input: { today: string; since: string; working: boolean; present: boolean; onLeave: boolean; holiday: boolean }): AttendanceDayStatus {
  if (input.present) return "present"
  if (date < input.since) return "not_tracked"
  if (input.onLeave && input.working) return "leave"
  if (input.holiday) return "holiday"
  if (!input.working) return "day_off"
  if (date >= input.today) return "upcoming"
  return "absent"
}

/*
 * Today is never counted as absent because the person may still check in.
 * Days before "since" (when the person joined, or when the company started
 * tracking attendance) are not counted, so nobody looks absent for days
 * before they could have checked in.
 */
export function buildAttendanceMonth(input: {
  month: string
  today: string
  since: string
  calendar: LeaveCalendar
  records: AttendanceRecord[]
  leave: LeaveSpan[]
}): { days: AttendanceDay[]; summary: AttendanceSummary } {
  const { from, to } = monthRange(input.month)
  const recordsByDate = new Map(input.records.map((record) => [record.workDate, record]))
  const days: AttendanceDay[] = []
  const summary: AttendanceSummary = { presentDays: 0, workedMinutes: 0, leaveDays: 0, absentDays: 0 }

  for (let offset = 0; offset <= daysBetween(from, to); offset += 1) {
    const date = shiftDate(from, offset)
    const record = recordsByDate.get(date)
    const leave = input.leave.find((span) => span.startDate <= date && span.endDate >= date)
    const working = isWorkingDay(date, input.calendar)
    const holiday = input.calendar.holidays.get(date) ?? null
    const status = dayStatus(date, { today: input.today, since: input.since, working, present: Boolean(record), onLeave: Boolean(leave), holiday: Boolean(holiday) })
    const minutes = record ? workedMinutes(record) : 0
    const leaveDays = leave && working && date >= input.since ? (leave.dayPart === "full" ? 1 : 0.5) : 0

    if (status === "present") summary.presentDays += 1
    if (status === "absent") summary.absentDays += 1
    summary.workedMinutes += minutes
    summary.leaveDays += leaveDays

    days.push({
      date,
      status,
      checkInAt: record?.checkInAt ?? null,
      checkOutAt: record?.checkOutAt ?? null,
      minutes,
      leaveType: leave?.leaveType ?? null,
      leaveDays,
      holiday,
    })
  }
  return { days, summary }
}
