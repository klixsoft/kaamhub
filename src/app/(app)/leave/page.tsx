import { CalendarDaysIcon } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"
import { ButtonLink } from "@/components/layout/button-link"
import { EmptyState } from "@/components/layout/empty-state"
import { SectionHeading } from "@/components/layout/section-heading"
import { LeaveBalances } from "@/components/leave/leave-balances"
import { LeavePage } from "@/components/leave/leave-page"
import { LeaveRequestsList } from "@/components/leave/leave-requests-list"
import { RequestLeaveButton } from "@/components/leave/request-leave-button"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { can, requirePermission } from "@/server/auth/session"
import { leaveBalances, leaveRequestsFor, listLeaveTypes } from "@/server/modules/leave/queries"
import { requireModule } from "@/server/modules/settings/guards"

export const metadata: Metadata = { title: "My leave" }

async function MyLeave() {
  const user = await requirePermission("dashboard:view")
  await requireModule("leave")
  const today = todayIso()
  const year = Number(today.slice(0, 4))
  const [balances, requests, activeTypes] = await Promise.all([leaveBalances(user.id, year), leaveRequestsFor(user.id, year), listLeaveTypes({ activeOnly: true })])
  const activeIds = new Set(activeTypes.map((type) => type.id))
  const requestable = balances.filter((balance) => activeIds.has(balance.leaveTypeId))

  if (activeTypes.length === 0 && requests.length === 0) {
    return (
      <EmptyState
        icon={CalendarDaysIcon}
        title="Leave is not set up yet"
        description={can(user, "leave:manage") ? "Add the kinds of leave your company offers, your holidays and your work week." : "Ask HR or an administrator to add the leave types your company offers."}
        action={can(user, "leave:manage") ? <ButtonLink href="/leave/settings">Set up leave</ButtonLink> : null}
        className="rounded-lg border border-dashed"
      />
    )
  }

  return (
    <>
      <SectionHeading title={`Balances for ${year}`} actions={requestable.length > 0 ? <RequestLeaveButton balances={requestable} today={today} /> : null} />
      <LeaveBalances balances={balances} />
      <section aria-labelledby="my-requests" className="flex flex-col gap-3">
        <h2 id="my-requests" className="text-lg font-semibold tracking-tight">
          Requests
        </h2>
        <LeaveRequestsList requests={requests} today={today} canCancelOwn />
      </section>
    </>
  )
}

export default function MyLeavePage() {
  return (
    <LeavePage current="/leave" subtitle="Your balances and requests. Weekends and holidays are never counted.">
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <MyLeave />
      </Suspense>
    </LeavePage>
  )
}
