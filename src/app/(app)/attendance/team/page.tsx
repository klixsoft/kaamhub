import type { Metadata } from "next"
import { Suspense } from "react"
import { AttendanceNav } from "@/components/attendance/attendance-nav"
import { TeamAttendance } from "@/components/attendance/team-attendance"
import { MonthNav } from "@/components/layout/month-nav"
import { PageHeader } from "@/components/layout/page-header"
import { SectionHeading } from "@/components/layout/section-heading"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { monthLabel, parseMonth } from "@/lib/months"
import { requirePermission } from "@/server/auth/session"
import { attendanceForMonth } from "@/server/modules/attendance/queries"
import { requireModule } from "@/server/modules/settings/guards"

export const metadata: Metadata = { title: "Team attendance" }

async function Team({ searchParams }: { searchParams: PageProps<"/attendance/team">["searchParams"] }) {
  await requirePermission("leave:manage")
  await requireModule("leave")
  const current = todayIso().slice(0, 7)
  const month = parseMonth((await searchParams).month, current)
  return (
    <>
      <AttendanceNav current="/attendance/team" />
      <SectionHeading
        title={monthLabel(month)}
        description="Absent counts working days before today with no check-in and no approved leave."
        actions={<MonthNav base="/attendance/team" month={month} latest={current} />}
      />
      <TeamAttendance people={await attendanceForMonth(month)} month={month} />
    </>
  )
}

export default function TeamAttendancePage({ searchParams }: PageProps<"/attendance/team">) {
  return (
    <PageHeader title="Attendance" subtitle="Everyone's attendance for the month. Open a person for their daily record." className="max-w-5xl">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Team searchParams={searchParams} />
      </Suspense>
    </PageHeader>
  )
}
