import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { MemberTimeReport } from "@/components/people/member-time"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { addMonths, todayIso } from "@/lib/dates"
import { loadMemberContext } from "@/server/modules/people/context"
import { memberMonthTime } from "@/server/modules/people/record"

export const metadata: Metadata = { title: "Time" }

type TimePageProps = PageProps<"/people/[userId]/time">

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))
}

async function MemberTime({ params, searchParams }: Pick<TimePageProps, "params" | "searchParams">) {
  const [{ userId }, query] = await Promise.all([params, searchParams])
  const { member, canViewTime } = await loadMemberContext(userId)
  if (!canViewTime) notFound()

  const current = todayIso().slice(0, 7)
  const requested = typeof query.month === "string" && MONTH.test(query.month) ? query.month : current
  const previous = addMonths(`${requested}-01`, -1).slice(0, 7)
  const next = addMonths(`${requested}-01`, 1).slice(0, 7)
  const base = `/people/${member.id}/time`

  return (
    <>
      <SectionHeading
        title="Time"
        description={`Hours ${member.name} logged in ${monthLabel(requested)}.`}
        actions={
          <>
            <Button variant="outline" render={<Link href={`${base}?month=${previous}`} />} nativeButton={false}>
              {monthLabel(previous)}
            </Button>
            {requested < current ? (
              <Button variant="outline" render={<Link href={`${base}?month=${next}`} />} nativeButton={false}>
                {monthLabel(next)}
              </Button>
            ) : null}
          </>
        }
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
