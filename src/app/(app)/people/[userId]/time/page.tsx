import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { MonthNav } from "@/components/layout/month-nav"
import { SectionHeading } from "@/components/layout/section-heading"
import { MemberTimeReport } from "@/components/people/member-time"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { monthLabel, parseMonth } from "@/lib/months"
import { loadMemberContext } from "@/server/modules/people/context"
import { memberMonthTime } from "@/server/modules/people/record"

export const metadata: Metadata = { title: "Time" }

type TimePageProps = PageProps<"/people/[userId]/time">

async function MemberTime({ params, searchParams }: Pick<TimePageProps, "params" | "searchParams">) {
  const [{ userId }, query] = await Promise.all([params, searchParams])
  const { member, canViewTime } = await loadMemberContext(userId)
  if (!canViewTime) notFound()

  const current = todayIso().slice(0, 7)
  const requested = parseMonth(query.month, current)

  return (
    <>
      <SectionHeading
        title="Time"
        description={`Hours ${member.name} logged in ${monthLabel(requested)}.`}
        actions={<MonthNav base={`/people/${member.id}/time`} month={requested} latest={current} />}
      />
      <MemberTimeReport time={await memberMonthTime(member.id, requested)} />
    </>
  )
}
export default function MemberTimePage({ params, searchParams }: TimePageProps) {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <MemberTime params={params} searchParams={searchParams} />
    </Suspense>
  )
}
