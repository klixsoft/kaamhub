import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ApprovalsList } from "@/components/leave/approvals-list"
import { LeavePage } from "@/components/leave/leave-page"
import { Skeleton } from "@/components/ui/skeleton"
import { requirePermission } from "@/server/auth/session"
import { canApproveLeave, pendingApprovals } from "@/server/modules/leave/queries"
import { requireModule } from "@/server/modules/settings/guards"

export const metadata: Metadata = { title: "Leave approvals" }

async function Approvals() {
  const user = await requirePermission("dashboard:view")
  await requireModule("leave")
  if (!(await canApproveLeave(user))) notFound()
  return <ApprovalsList requests={await pendingApprovals(user)} />
}

export default function LeaveApprovalsPage() {
  return (
    <LeavePage current="/leave/approvals" subtitle="Requests from people who report to you, or from everyone if you manage leave.">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Approvals />
      </Suspense>
    </LeavePage>
  )
}
