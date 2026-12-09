import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { AttendanceDay, AttendanceDayStatus } from "@/lib/attendance"
import { formatMinutes } from "@/lib/duration"
import { cn } from "@/lib/utils"

const STATUS: Record<AttendanceDayStatus, { label: string; variant: "outline" | "secondary" | "destructive" | "ghost" }> = {
  present: { label: "Present", variant: "outline" },
  leave: { label: "On leave", variant: "secondary" },
  holiday: { label: "Holiday", variant: "secondary" },
  day_off: { label: "Day off", variant: "ghost" },
  absent: { label: "Absent", variant: "destructive" },
  upcoming: { label: "—", variant: "ghost" },
  not_tracked: { label: "Not tracked", variant: "ghost" },
}

const dayFormat = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
const timeFormat = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" })

function detail(day: AttendanceDay): string | null {
  if (day.holiday) return day.holiday
  if (day.leaveType) return day.leaveDays === 0.5 ? `${day.leaveType}, half day` : day.leaveType
  return null
}

export function AttendanceDays({ days, today }: { days: AttendanceDay[]; today: string }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <caption className="sr-only">Attendance by day</caption>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead>Day</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden sm:table-cell">In</TableHead>
            <TableHead className="hidden sm:table-cell">Out</TableHead>
            <TableHead className="text-right">Hours</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map((day) => {
            const status = STATUS[day.status]
            const note = detail(day)
            return (
              <TableRow key={day.date} className={cn(day.status === "day_off" && "text-muted-foreground", day.date === today && "bg-muted/30")}>
                <TableCell className="font-medium whitespace-nowrap tabular-nums">
                  <time dateTime={day.date}>{dayFormat.format(new Date(`${day.date}T00:00:00Z`))}</time>
                </TableCell>
                <TableCell>
                  <span className="flex flex-wrap items-center gap-2">
                    {status.label === "—" ? <span className="text-muted-foreground">—</span> : <Badge variant={status.variant}>{status.label}</Badge>}
                    {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
                  </span>
                </TableCell>
                <TableCell className="hidden tabular-nums sm:table-cell">{day.checkInAt ? timeFormat.format(day.checkInAt) : "—"}</TableCell>
                <TableCell className="hidden tabular-nums sm:table-cell">{day.checkOutAt ? timeFormat.format(day.checkOutAt) : day.checkInAt ? "Not yet" : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{day.minutes > 0 ? formatMinutes(day.minutes) : "—"}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
