import type { LeaveDayPart } from "@/config/leave"
import { daysBetween, shiftDate } from "./dates"

export interface LeaveCalendar {
  workDays: readonly number[]
  holidays: ReadonlyMap<string, string>
}

export function isWorkingDay(isoDate: string, calendar: LeaveCalendar): boolean {
  const weekday = new Date(`${isoDate}T00:00:00Z`).getUTCDay()
  return calendar.workDays.includes(weekday) && !calendar.holidays.has(isoDate)
}

export function workingDaysIn(startDate: string, endDate: string, calendar: LeaveCalendar): string[] {
  const days: string[] = []
  for (let offset = 0; offset <= daysBetween(startDate, endDate); offset += 1) {
    const day = shiftDate(startDate, offset)
    if (isWorkingDay(day, calendar)) days.push(day)
  }
  return days
}

/*
 * Weekends and holidays inside a request are not charged against the
 * balance, so a Thursday-to-Monday request costs only the working days in it.
 */
export function leaveDaysFor(request: { startDate: string; endDate: string; dayPart: LeaveDayPart }, calendar: LeaveCalendar): number {
  const working = workingDaysIn(request.startDate, request.endDate, calendar).length
  return request.dayPart === "full" ? working : working * 0.5
}

export function formatDays(days: number): string {
  const value = Number.isInteger(days) ? String(days) : days.toFixed(1)
  return `${value} ${days === 1 ? "day" : "days"}`
}
