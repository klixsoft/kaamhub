import type { ReactNode } from "react"
import { Suspense } from "react"
import { PageHeader } from "@/components/layout/page-header"
import { Skeleton } from "@/components/ui/skeleton"
import { can, requireUser } from "@/server/auth/session"
import { canApproveLeave, pendingApprovalCount } from "@/server/modules/leave/queries"
import { LeaveNav, type LeaveSection } from "./leave-nav"

async function LeaveNavigation({ current }: { current: LeaveSection }) {
  const user = await requireUser()
  const [canApprove, pendingCount] = await Promise.all([canApproveLeave(user), pendingApprovalCount(user)])
  return <LeaveNav current={current} canApprove={canApprove} canManage={can(user, "leave:manage")} pendingCount={pendingCount} />
}

export function LeavePage({ current, subtitle, children }: { current: LeaveSection; subtitle: string; children: ReactNode }) {
  return (
    <PageHeader
      title="Leave"
      subtitle={subtitle}
      className="max-w-5xl"
      actions={
        <Suspense fallback={<Skeleton className="h-9 w-72" />}>
          <LeaveNavigation current={current} />
        </Suspense>
      }
    >
      {children}
    </PageHeader>
  )
}
