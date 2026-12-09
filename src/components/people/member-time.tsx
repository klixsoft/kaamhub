import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { formatMinutes } from "@/lib/duration"
import { formatDate } from "@/lib/format"
import type { MemberMonthTime } from "@/server/modules/people/record"

export function MemberTimeReport({ time }: { time: MemberMonthTime }) {
  if (time.entries.length === 0) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No time logged this month.</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border">
        <div className="space-y-1 bg-card p-4">
          <dt className="text-xs text-muted-foreground">Total</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMinutes(time.totalMinutes)}</dd>
        </div>
        <div className="space-y-1 bg-card p-4">
          <dt className="text-xs text-muted-foreground">Billable</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMinutes(time.billableMinutes)}</dd>
        </div>
      </dl>

      <section aria-labelledby="time-by-project" className="flex flex-col gap-3">
        <h3 id="time-by-project" className="font-semibold">
          By project
        </h3>
        <ul className="divide-y rounded-lg border">
          {time.byProject.map((row) => (
            <li key={row.projectId} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <Link href={`/projects/${row.projectId}/time`} className="font-medium hover:underline">
                {row.name} <span className="font-mono text-xs text-muted-foreground">{row.code}</span>
              </Link>
              <span className="tabular-nums">
                {formatMinutes(row.minutes)}
                <span className="text-muted-foreground"> · {formatMinutes(row.billableMinutes)} billable</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="time-entries" className="flex flex-col gap-3">
        <h3 id="time-entries" className="font-semibold">
          Entries
        </h3>
        <ul className="divide-y rounded-lg border">
          {time.entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2 p-3 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{formatDate(entry.workDate)}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · <span className="font-mono text-xs">{entry.taskNumber ? `${entry.projectCode}-${entry.taskNumber}` : entry.projectCode}</span>
                  {entry.taskTitle ? ` ${entry.taskTitle}` : ""}
                </span>
                {entry.note ? <span className="block text-muted-foreground">{entry.note}</span> : null}
              </span>
              <span className="flex items-center gap-2 tabular-nums">
                {entry.billable ? <Badge variant="outline">Billable</Badge> : null}
                {formatMinutes(entry.minutes)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
