import { LEAVE_DAY_PART_LABELS, type LeaveDayPart } from "@/config/leave"
import { formatDate } from "@/lib/format"
import { formatDays } from "@/lib/leave-days"

export function LeaveDates({ startDate, endDate, dayPart, days }: { startDate: string; endDate: string; dayPart: LeaveDayPart; days: number }) {
  const range = startDate === endDate ? formatDate(startDate) : `${formatDate(startDate)} – ${formatDate(endDate)}`
  return (
    <span>
      {range}
      <span className="text-muted-foreground">
        {" "}
        · {formatDays(days)}
        {dayPart === "full" ? null : `, ${LEAVE_DAY_PART_LABELS[dayPart].toLowerCase()}`}
      </span>
    </span>
  )
}
