import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { AttendanceDays } from "@/components/attendance/attendance-days"
import { AttendanceSummary } from "@/components/attendance/attendance-summary"
import { MonthNav } from "@/components/layout/month-nav"
import { SectionHeading } from "@/components/layout/section-heading"
import { AdjustBalanceButton } from "@/components/leave/adjust-balance-button"
import { LeaveBalances } from "@/components/leave/leave-balances"
import { LeaveRequestsList } from "@/components/leave/leave-requests-list"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { monthLabel, parseMonth } from "@/lib/months"
import { attendanceForMonth } from "@/server/modules/attendance/queries"
import { leaveBalances, leaveRequestsFor } from "@/server/modules/leave/queries"
import { loadMemberContext } from "@/server/modules/people/context"

export const metadata: Metadata = { title: "Leave and attendance" }

type LeavePageProps = PageProps<"/people/[userId]/leave">

async function MemberLeave({ params, searchParams }: Pick<LeavePageProps, "params" | "searchParams">) {
  const [{ userId }, query] = await Promise.all([params, searchParams])
  const { member, isSelf, canViewLeave, canAdjustLeave } = await loadMemberContext(userId)
  if (!canViewLeave) notFound()

  const today = todayIso()
  const year = Number(today.slice(0, 4))
  const current = today.slice(0, 7)
  const month = parseMonth(query.month, current)
  const [balances, requests, [attendance]] = await Promise.all([leaveBalances(member.id, year), leaveRequestsFor(member.id, year), attendanceForMonth(month, [member.id])])

  return (
    <>
      <SectionHeading
        title={`Leave in ${year}`}
        actions={
          canAdjustLeave && balances.length > 0 ? (
            <AdjustBalanceButton userId={member.id} name={member.name} year={year} types={balances.map((balance) => ({ value: balance.leaveTypeId, label: balance.name }))} />
          ) : null
        }
      />
      {balances.length > 0 ? <LeaveBalances balances={balances} /> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No leave types are set up yet.</p>}
      <LeaveRequestsList requests={requests} today={today} canCancelOwn={isSelf} />

      <SectionHeading title={`Attendance in ${monthLabel(month)}`} actions={<MonthNav base={`/people/${member.id}/leave`} month={month} latest={current} />} />
      {attendance ? (
        <>
          <AttendanceSummary summary={attendance.summary} />
          <AttendanceDays days={attendance.days} today={today} />
        </>
      ) : null}
    </>
  )
}

export default function MemberLeavePage({ params, searchParams }: LeavePageProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <MemberLeave params={params} searchParams={searchParams} />
    </Suspense>
  )
}
