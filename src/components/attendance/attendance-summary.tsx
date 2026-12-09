import { formatMinutes } from "@/lib/duration"
import { formatDays } from "@/lib/leave-days"
import type { AttendanceSummary as Summary } from "@/lib/attendance"

export function AttendanceSummary({ summary }: { summary: Summary }) {
  const items = [
    { label: "Days present", value: String(summary.presentDays) },
    { label: "Hours worked", value: formatMinutes(summary.workedMinutes) },
    { label: "Leave", value: formatDays(summary.leaveDays) },
    { label: "Absent", value: String(summary.absentDays) },
  ]
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="space-y-1 bg-card p-4">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="text-lg font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
