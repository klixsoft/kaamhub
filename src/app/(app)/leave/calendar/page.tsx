import type { Metadata } from "next"
import { Suspense } from "react"
import { MonthNav } from "@/components/layout/month-nav"
import { SectionHeading } from "@/components/layout/section-heading"
import { LeavePage } from "@/components/leave/leave-page"
import { TeamCalendar } from "@/components/leave/team-calendar"
import { Skeleton } from "@/components/ui/skeleton"
import { monthRange } from "@/lib/attendance"
import { todayIso } from "@/lib/dates"
import { monthLabel, parseMonth } from "@/lib/months"
import { can, requirePermission } from "@/server/auth/session"
import { approvedLeaveBetween, leaveCalendar } from "@/server/modules/leave/queries"
import { requireModule } from "@/server/modules/settings/guards"

export const metadata: Metadata = { title: "Team calendar" }

async function Calendar({ searchParams }: { searchParams: PageProps<"/leave/calendar">["searchParams"] }) {
  const user = await requirePermission("dashboard:view")
  await requireModule("leave")
  const today = todayIso()
  const month = parseMonth((await searchParams).month, today.slice(0, 7))
  const { from, to } = monthRange(month)
  const [calendar, leave] = await Promise.all([leaveCalendar(from, to), approvedLeaveBetween(from, to)])
  const seesTypes = can(user, "leave:manage")

  return (
    <>
      <SectionHeading title={monthLabel(month)} description="Who is away on each working day, and company holidays." actions={<MonthNav base="/leave/calendar" month={month} />} />
      <TeamCalendar from={from} to={to} today={today} calendar={calendar} leave={leave} showTypesFor={(userId) => seesTypes || userId === user.id} />
    </>
  )
}

export default function TeamCalendarPage({ searchParams }: PageProps<"/leave/calendar">) {
  return (
    <LeavePage current="/leave/calendar" subtitle="Approved leave across the team. The kind of leave is shown only to you and to people who manage leave.">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </LeavePage>
  )
}
