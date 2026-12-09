"use client"

import { CheckIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormField } from "@/components/forms/form-field"
import { EmptyState } from "@/components/layout/empty-state"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useServerAction } from "@/hooks/use-server-action"
import { formatDateTime } from "@/lib/format"
import { decideLeave } from "@/server/modules/leave/actions"
import type { LeaveRequestRow } from "@/server/modules/leave/queries"
import { LeaveDates } from "./leave-dates"

function DeclineForm({ request, onDone }: { request: LeaveRequestRow; onDone: () => void }) {
  const { isPending, run } = useServerAction()
  const [note, setNote] = useState("")
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        run(() => decideLeave({ requestId: request.id, decision: "rejected", note }), "Request declined", onDone)
      }}
    >
      <FormField id={`decline-${request.id}`} label="Note to the requester" required>
        <Textarea id={`decline-${request.id}`} value={note} onChange={(event) => setNote(event.target.value)} required minLength={3} maxLength={500} rows={3} />
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" variant="destructive" disabled={isPending || note.trim().length < 3}>
          Decline request
        </Button>
      </div>
    </form>
  )
}

function Decision({ request }: { request: LeaveRequestRow }) {
  const { isPending, run } = useServerAction()
  return (
    <div className="flex shrink-0 gap-2">
      <FormDialog
        title={`Decline ${request.userName}'s ${request.leaveType}?`}
        description="They are notified with your note."
        className="sm:max-w-lg"
        trigger={
          <Button variant="outline" disabled={isPending}>
            <XIcon aria-hidden />
            Decline
          </Button>
        }
      >
        {(close) => <DeclineForm request={request} onDone={close} />}
      </FormDialog>
      <Button disabled={isPending} onClick={() => run(() => decideLeave({ requestId: request.id, decision: "approved" }), `${request.userName}'s leave approved`)}>
        <CheckIcon aria-hidden />
        Approve
      </Button>
    </div>
  )
}

export function ApprovalsList({ requests }: { requests: LeaveRequestRow[] }) {
  if (requests.length === 0) {
    return <EmptyState icon={CheckIcon} title="Nothing waiting" description="New leave requests from your team appear here and in your notifications." className="rounded-lg border border-dashed" />
  }
  return (
    <ul className="divide-y rounded-lg border">
      {requests.map((request) => (
        <li key={request.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-medium">
              {request.userName} <span className="font-normal text-muted-foreground">· {request.leaveType}</span>
            </p>
            <p>
              <LeaveDates startDate={request.startDate} endDate={request.endDate} dayPart={request.dayPart} days={request.days} />
            </p>
            {request.reason ? <p className="text-muted-foreground">{request.reason}</p> : null}
            <p className="text-xs text-muted-foreground">Requested {formatDateTime(request.createdAt)}</p>
          </div>
          <Decision request={request} />
        </li>
      ))}
    </ul>
  )
}
