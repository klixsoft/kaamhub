import { Badge } from "@/components/ui/badge"
import { LEAVE_STATUS_LABELS, type LeaveStatus } from "@/config/leave"

const VARIANTS = { pending: "secondary", approved: "outline", rejected: "destructive", cancelled: "ghost" } as const

const DOTS: Record<LeaveStatus, string> = {
  pending: "bg-amber-500",
  approved: "bg-emerald-500",
  rejected: "bg-current",
  cancelled: "bg-muted-foreground",
}

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return (
    <Badge variant={VARIANTS[status]}>
      <span aria-hidden className={`size-1.5 rounded-full ${DOTS[status]}`} />
      {LEAVE_STATUS_LABELS[status]}
    </Badge>
  )
}
