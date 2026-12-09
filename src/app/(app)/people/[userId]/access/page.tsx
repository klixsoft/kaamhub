import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { MemberSessions } from "@/components/people/member-sessions"
import { MemberStatusActions } from "@/components/people/member-status-actions"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { GITHUB_PERMISSION_LABELS } from "@/config/domain"
import { describeAuditAction } from "@/lib/audit-format"
import { formatDateTime } from "@/lib/format"
import { listActiveSessions } from "@/server/auth/session-store"
import { loadMemberContext } from "@/server/modules/people/context"
import { memberGithubAccess, memberRecord } from "@/server/modules/people/record"

export const metadata: Metadata = { title: "Access and record" }

function Block({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="space-y-1">
        <h3 id={id} className="font-semibold">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

async function MemberAccess({ params }: { params: PageProps<"/people/[userId]/access">["params"] }) {
  const { userId } = await params
  const { member, isSelf, canEdit, canViewRecord } = await loadMemberContext(userId)
  if (!canEdit && !canViewRecord) notFound()

  const [sessions, grants, record] = await Promise.all([
    canEdit ? listActiveSessions(member.id) : null,
    memberGithubAccess(member.id),
    canViewRecord ? memberRecord(member.id) : null,
  ])

  return (
    <div className="flex flex-col gap-8">
      {canEdit && !isSelf ? (
        <Block id="account-status" title="Account" description="Send a new password link, or stop this person from signing in.">
          <MemberStatusActions userId={member.id} name={member.name} status={member.status} />
        </Block>
      ) : null}

      {sessions ? (
        <Block id="member-sessions" title="Signed-in devices" description="Devices with an active session.">
          <MemberSessions userId={member.id} name={member.name} sessions={sessions} canSignOut={!isSelf} />
        </Block>
      ) : null}

      <Block id="member-github" title="GitHub access" description="Repository access granted through project membership.">
        {grants.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No repository access.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {grants.map((grant) => (
              <li key={grant.repository} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <a href={grant.url} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                  {grant.repository}
                </a>
                <span className="flex items-center gap-2 text-muted-foreground">
                  {GITHUB_PERMISSION_LABELS[grant.permission]}
                  <Badge variant={grant.status === "failed" ? "destructive" : "outline"} title={grant.error ?? undefined}>
                    {grant.status.charAt(0).toUpperCase() + grant.status.slice(1)}
                  </Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Block>

      {record ? (
        <Block id="member-record" title="Record" description="Changes made to this account and actions this person took, newest first.">
          {record.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Nothing recorded yet.</p>
          ) : (
            <ol className="divide-y rounded-lg border">
              {record.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 p-3 text-sm">
                  <span>
                    <span className="font-medium">{describeAuditAction(entry.action)}</span>
                    <span className="text-muted-foreground"> by {entry.actorId === member.id ? member.name : (entry.actorName ?? "System")}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(entry.createdAt)}
                    {entry.ipAddress ? ` · ${entry.ipAddress}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Block>
      ) : null}
    </div>
  )
}

export default function MemberAccessPage({ params }: PageProps<"/people/[userId]/access">) {
  return (
    <>
      <SectionHeading title="Access and record" description="Sign-in, devices, repository access and the history of this account." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MemberAccess params={params} />
      </Suspense>
    </>
  )
}
