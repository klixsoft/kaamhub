import type { Metadata } from "next"
import { Suspense } from "react"
import { HolidaysList } from "@/components/leave/holidays-list"
import { LeavePage } from "@/components/leave/leave-page"
import { LeaveTypesList, NewLeaveTypeButton } from "@/components/leave/leave-types-list"
import { WorkWeekForm } from "@/components/leave/work-week-form"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { requirePermission } from "@/server/auth/session"
import { listHolidays, listLeaveTypes } from "@/server/modules/leave/queries"
import { requireModule } from "@/server/modules/settings/guards"
import { getSettings } from "@/server/modules/settings/queries"

export const metadata: Metadata = { title: "Leave settings" }

async function LeaveSettings() {
  await requirePermission("leave:manage")
  await requireModule("leave")
  const year = Number(todayIso().slice(0, 4))
  const [types, holidays, settings] = await Promise.all([listLeaveTypes(), listHolidays(year), getSettings("leave")])

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Leave types</CardTitle>
          <CardDescription>Each type has its own yearly allowance. Balances run from 1 January to 31 December.</CardDescription>
          <CardAction>
            <NewLeaveTypeButton />
          </CardAction>
        </CardHeader>
        <CardContent>
          <LeaveTypesList types={types} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Work week</CardTitle>
          <CardDescription>Days off are not counted as leave and never show as absent.</CardDescription>
        </CardHeader>
        <CardContent>
          <WorkWeekForm workDays={settings.workDays} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Holidays in {year}</CardTitle>
          <CardDescription>Company-wide days off. Leave requests skip them automatically.</CardDescription>
        </CardHeader>
        <CardContent>
          <HolidaysList holidays={holidays} year={year} />
        </CardContent>
      </Card>
    </div>
  )
}

export default function LeaveSettingsPage() {
  return (
    <LeavePage current="/leave/settings" subtitle="Leave types, the work week and company holidays.">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <LeaveSettings />
      </Suspense>
    </LeavePage>
  )
}
