import type { Metadata } from "next"
import { Suspense } from "react"
import { AttendanceDays } from "@/components/attendance/attendance-days"
import { AttendanceNav } from "@/components/attendance/attendance-nav"
import { AttendanceSummary } from "@/components/attendance/attendance-summary"
import { CheckInCard } from "@/components/attendance/check-in-card"
import { MonthNav } from "@/components/layout/month-nav"
import { PageHeader } from "@/components/layout/page-header"
import { SectionHeading } from "@/components/layout/section-heading"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { monthLabel, parseMonth } from "@/lib/months"
import { can, requirePermission } from "@/server/auth/session"
import { attendanceForMonth, todayAttendance } from "@/server/modules/attendance/queries"
import { approvedLeaveBetween } from "@/server/modules/leave/queries"
import { requireModule } from "@/server/modules/settings/guards"

export const metadata: Metadata = { title: "Attendance" }

async function MyAttendance({ searchParams }: { searchParams: PageProps<"/attendance">["searchParams"] }) {
  const user = await requirePermission("dashboard:view")
  await requireModule("leave")
  const today = todayIso()
  const current = today.slice(0, 7)
  const month = parseMonth((await searchParams).month, current)
  const [record, todayLeave, [selected]] = await Promise.all([todayAttendance(user.id), approvedLeaveBetween(today, today, [user.id]), attendanceForMonth(month, [user.id])])

  return (
    <>
      {can(user, "leave:manage") ? <AttendanceNav current="/attendance" /> : null}
      <CheckInCard record={record} onLeave={todayLeave[0]?.leaveType ?? null} />
      <SectionHeading title={monthLabel(month)} actions={<MonthNav base="/attendance" month={month} latest={current} />} />
      {selected ? (
        <>
          <AttendanceSummary summary={selected.summary} />
          <AttendanceDays days={selected.days} today={today} />
        </>
      ) : null}
    </>
  )
}

export default function AttendancePage({ searchParams }: PageProps<"/attendance">) {
  return (
    <PageHeader title="Attendance" subtitle="Check in when you start work and check out when you finish." className="max-w-4xl">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MyAttendance searchParams={searchParams} />
      </Suspense>
    </PageHeader>
  )
}
