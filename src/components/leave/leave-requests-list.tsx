"use client"

import { ConfirmDialog } from "@/components/forms/confirm-dialog"
import { Button } from "@/components/ui/button"
import { useServerAction } from "@/hooks/use-server-action"
import { cancelLeave } from "@/server/modules/leave/actions"
import type { LeaveRequestRow } from "@/server/modules/leave/queries"
import { LeaveDates } from "./leave-dates"
import { LeaveStatusBadge } from "./leave-status-badge"

function canCancel(request: LeaveRequestRow, today: string): boolean {
  return request.status === "pending" || (request.status === "approved" && request.startDate > today)
}

function CancelButton({ request }: { request: LeaveRequestRow }) {
  const { isPending, run } = useServerAction()
  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm" disabled={isPending}>
          Cancel
        </Button>
      }
      title="Cancel this leave?"
      description={request.status === "approved" ? "The days go back to your balance and your approver is told." : "The request is withdrawn before anyone decides it."}
      confirmLabel="Cancel leave"
      destructive
      onConfirm={() => run(() => cancelLeave({ requestId: request.id }), "Leave cancelled")}
    />
  )
}

export function LeaveRequestsList({ requests, today, canCancelOwn }: { requests: LeaveRequestRow[]; today: string; canCancelOwn: boolean }) {
  if (requests.length === 0) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No leave requested this year.</p>
  }
  return (
    <ul className="divide-y rounded-lg border">
      {requests.map((request) => (
        <li key={request.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1 text-sm">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{request.leaveType}</span>
              <LeaveStatusBadge status={request.status} />
            </p>
            <p>
              <LeaveDates startDate={request.startDate} endDate={request.endDate} dayPart={request.dayPart} days={request.days} />
            </p>
            {request.reason ? <p className="text-muted-foreground">{request.reason}</p> : null}
            {request.decidedBy ? (
              <p className="text-muted-foreground">
                {request.status === "approved" ? "Approved" : "Declined"} by {request.decidedBy}
                {request.decisionNote ? `: “${request.decisionNote}”` : null}
              </p>
            ) : null}
          </div>
          {canCancelOwn && canCancel(request, today) ? <CancelButton request={request} /> : null}
        </li>
      ))}
    </ul>
  )
}
