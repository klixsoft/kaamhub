"use client"

import { LogInIcon, LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useServerAction } from "@/hooks/use-server-action"
import { formatMinutes } from "@/lib/duration"
import { workedMinutes } from "@/lib/attendance"
import { checkIn, checkOut } from "@/server/modules/attendance/actions"

const timeFormat = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" })

interface CheckInCardProps {
  record: { checkInAt: Date; checkOutAt: Date | null } | null
  onLeave: string | null
}

function status({ record, onLeave }: CheckInCardProps): string {
  if (record?.checkOutAt) return `Checked in at ${timeFormat.format(record.checkInAt)} and out at ${timeFormat.format(record.checkOutAt)} · ${formatMinutes(workedMinutes(record))}`
  if (record) return `Checked in at ${timeFormat.format(record.checkInAt)}`
  if (onLeave) return `You are on ${onLeave} today. Check in only if you are working.`
  return "You have not checked in yet."
}

export function CheckInCard(props: CheckInCardProps) {
  const { isPending, run } = useServerAction()
  const { record } = props
  return (
    <section aria-labelledby="today-heading" className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h2 id="today-heading" className="font-semibold">
          Today
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {status(props)}
        </p>
      </div>
      {!record ? (
        <Button disabled={isPending} onClick={() => run(() => checkIn({}), "Checked in")}>
          <LogInIcon aria-hidden />
          Check in
        </Button>
      ) : !record.checkOutAt ? (
        <Button variant="outline" disabled={isPending} onClick={() => run(() => checkOut({}), "Checked out")}>
          <LogOutIcon aria-hidden />
          Check out
        </Button>
      ) : null}
    </section>
  )
}
