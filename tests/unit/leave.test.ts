import { describe, expect, it } from "vitest"
import { buildAttendanceMonth } from "@/lib/attendance"
import { leaveDaysFor, workingDaysIn } from "@/lib/leave-days"

const sundayToFriday = { workDays: [0, 1, 2, 3, 4, 5], holidays: new Map([["2026-10-21", "Dashain"]]) }

describe("leave days", () => {
  it("skips the weekly day off and company holidays", () => {
    expect(workingDaysIn("2026-10-16", "2026-10-22", sundayToFriday)).toEqual(["2026-10-16", "2026-10-18", "2026-10-19", "2026-10-20", "2026-10-22"])
    expect(leaveDaysFor({ startDate: "2026-10-16", endDate: "2026-10-22", dayPart: "full" }, sundayToFriday)).toBe(5)
  })

  it("charges half a day for a half-day request and nothing on a day off", () => {
    expect(leaveDaysFor({ startDate: "2026-10-19", endDate: "2026-10-19", dayPart: "first_half" }, sundayToFriday)).toBe(0.5)
    expect(leaveDaysFor({ startDate: "2026-10-17", endDate: "2026-10-17", dayPart: "full" }, sundayToFriday)).toBe(0)
  })
})

describe("attendance month", () => {
  const month = buildAttendanceMonth({
    month: "2026-10",
    today: "2026-10-22",
    since: "2026-10-05",
    calendar: sundayToFriday,
    records: [{ workDate: "2026-10-19", checkInAt: new Date("2026-10-19T03:15:00Z"), checkOutAt: new Date("2026-10-19T11:45:00Z") }],
    leave: [{ startDate: "2026-10-20", endDate: "2026-10-20", dayPart: "second_half", leaveType: "Sick leave" }],
  })
  const status = (date: string) => month.days.find((day) => day.date === date)?.status

  it("labels each day", () => {
    expect(status("2026-10-01")).toBe("not_tracked")
    expect(status("2026-10-17")).toBe("day_off")
    expect(status("2026-10-18")).toBe("absent")
    expect(status("2026-10-19")).toBe("present")
    expect(status("2026-10-20")).toBe("leave")
    expect(status("2026-10-21")).toBe("holiday")
    expect(status("2026-10-22")).toBe("upcoming")
  })

  it("totals presence, hours, leave and absences", () => {
    expect(month.summary.presentDays).toBe(1)
    expect(month.summary.workedMinutes).toBe(510)
    expect(month.summary.leaveDays).toBe(0.5)
    expect(month.summary.absentDays).toBe(12)
  })
})
