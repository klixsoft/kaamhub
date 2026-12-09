import { CalendarDaysIcon } from "lucide-react"
import { EmptyState } from "@/components/layout/empty-state"
import { Badge } from "@/components/ui/badge"
import { daysBetween, shiftDate } from "@/lib/dates"
import { isWorkingDay, type LeaveCalendar } from "@/lib/leave-days"
import type { ApprovedLeaveRow } from "@/server/modules/leave/queries"

interface TeamCalendarProps {
  from: string
  to: string
  today: string
  calendar: LeaveCalendar
  leave: ApprovedLeaveRow[]
  showTypesFor: (userId: string) => boolean
}

const dayLabel = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })

export function TeamCalendar({ from, to, today, calendar, leave, showTypesFor }: TeamCalendarProps) {
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, offset) => shiftDate(from, offset))
    .map((date) => ({
      date,
      holiday: calendar.holidays.get(date) ?? null,
      away: isWorkingDay(date, calendar) ? leave.filter((span) => span.startDate <= date && span.endDate >= date) : [],
    }))
    .filter((day) => day.holiday || day.away.length > 0)

  if (days.length === 0) {
    return <EmptyState icon={CalendarDaysIcon} title="Everyone is in this month" description="Approved leave and company holidays appear here." className="rounded-lg border border-dashed" />
  }

  return (
    <ol className="divide-y rounded-lg border">
      {days.map((day) => (
        <li key={day.date} className="flex flex-col gap-2 p-3 text-sm sm:flex-row sm:items-start sm:gap-4">
          <time dateTime={day.date} className={`w-28 shrink-0 font-medium tabular-nums ${day.date === today ? "text-primary" : ""}`}>
            {dayLabel.format(new Date(`${day.date}T00:00:00Z`))}
            {day.date === today ? <span className="sr-only"> (today)</span> : null}
          </time>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {day.holiday ? <Badge variant="secondary">Holiday · {day.holiday}</Badge> : null}
            {day.away.map((span) => (
              <Badge key={span.userId} variant="outline">
                {span.userName}
                {span.dayPart === "full" ? null : " · half day"}
                {showTypesFor(span.userId) ? <span className="text-muted-foreground"> · {span.leaveType}</span> : null}
              </Badge>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}
