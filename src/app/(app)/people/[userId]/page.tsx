import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { Skeleton } from "@/components/ui/skeleton"
import { ENGAGEMENT_TYPE_LABELS } from "@/config/domain"
import { todayIso } from "@/lib/dates"
import { formatMinutes } from "@/lib/duration"
import { formatDate, formatDateTime } from "@/lib/format"
import { loadMemberContext } from "@/server/modules/people/context"
import { memberSummary } from "@/server/modules/people/record"

export const metadata: Metadata = { title: "Person" }

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children || "—"}</dd>
    </div>
  )
}

async function MemberOverview({ params }: { params: PageProps<"/people/[userId]">["params"] }) {
  const { userId } = await params
  const { user, member, canViewTime } = await loadMemberContext(userId)
  const summary = await memberSummary(user, member.id, todayIso().slice(0, 7))
  const profile = member.profile

  const stats = [
    { label: "Active projects", value: String(summary.activeProjects) },
    { label: "Open cards", value: String(summary.openCards) },
    ...(canViewTime ? [{ label: "Time this month", value: formatMinutes(summary.minutesThisMonth) }] : []),
    { label: "Last active", value: summary.lastActiveAt ? formatDateTime(summary.lastActiveAt) : "Never signed in" },
  ]

  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="space-y-1 bg-card p-4">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="facts-heading" className="flex flex-col gap-4">
        <h2 id="facts-heading" className="text-lg font-semibold tracking-tight">
          Profile
        </h2>
        <dl className="grid gap-x-6 gap-y-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Email">
            <a href={`mailto:${member.email}`} className="hover:underline">
              {member.email}
            </a>
          </Fact>
          <Fact label="Phone">{profile?.phone}</Fact>
          <Fact label="Employee code">{profile?.employeeCode}</Fact>
          <Fact label="Department">{profile?.department?.name}</Fact>
          <Fact label="Designation">{profile?.designation?.name}</Fact>
          <Fact label="Reports to">
            {profile?.manager ? (
              <Link href={`/people/${profile.manager.id}`} className="hover:underline">
                {profile.manager.name}
              </Link>
            ) : null}
          </Fact>
          <Fact label="Engagement">{profile?.engagementType ? ENGAGEMENT_TYPE_LABELS[profile.engagementType] : null}</Fact>
          <Fact label="Joined on">{profile?.joinedOn ? formatDate(profile.joinedOn) : null}</Fact>
          <Fact label="Engagement ends">{profile?.engagementEndsOn ? formatDate(profile.engagementEndsOn) : null}</Fact>
          <Fact label="Access expires">{member.accessExpiresAt ? formatDate(member.accessExpiresAt) : null}</Fact>
          <Fact label="GitHub">{member.githubUsername ? <span className="font-mono">@{member.githubUsername}</span> : "Not connected"}</Fact>
          <Fact label="Account created">{formatDate(member.createdAt)}</Fact>
        </dl>
      </section>
    </>
  )
}

export default function MemberOverviewPage({ params }: PageProps<"/people/[userId]">) {
  return (
    <>
      <SectionHeading title="Overview" description="Who this person is and what they are working on." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MemberOverview params={params} />
      </Suspense>
    </>
  )
}
