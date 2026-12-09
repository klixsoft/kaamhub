import { Suspense } from "react"
import { SectionNav, type SectionNavItem } from "@/components/layout/section-nav"
import { RoleBadge, UserStatusBadge } from "@/components/people/badges"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { initials } from "@/lib/format"
import { loadMemberContext, type MemberContext } from "@/server/modules/people/context"

function navigationFor(base: string, context: MemberContext): SectionNavItem[] {
  return [
    { href: base, label: "Overview", icon: "overview", exact: true },
    ...(context.canEdit ? [{ href: `${base}/details`, label: "Details", icon: "profile" } as const] : []),
    { href: `${base}/work`, label: "Projects and cards", icon: "work" },
    ...(context.canViewTime ? [{ href: `${base}/time`, label: "Time", icon: "time" } as const] : []),
    ...(context.canViewLeave ? [{ href: `${base}/leave`, label: "Leave and attendance", icon: "leave" } as const] : []),
    ...(context.canViewLetters ? [{ href: `${base}/letters`, label: "Letters", icon: "letters" } as const] : []),
    ...(context.canEdit || context.canViewRecord ? [{ href: `${base}/access`, label: "Access and record", icon: "access" } as const] : []),
  ]
}

async function MemberWorkspace({ params, children }: { params: LayoutProps<"/people/[userId]">["params"]; children: React.ReactNode }) {
  const { userId } = await params
  const context = await loadMemberContext(userId)
  const { member } = context

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6 lg:flex-row lg:gap-8">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-16 lg:w-60 lg:shrink-0 lg:self-start">
        <header className="flex items-start gap-3 lg:flex-col">
          <Avatar className="size-12">
            {member.image ? <AvatarImage src={member.image} alt="" /> : null}
            <AvatarFallback>{initials(member.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">{member.name}</h1>
            <p className="truncate text-sm text-muted-foreground">{member.profile?.designation?.name ?? member.email}</p>
            <div className="flex flex-wrap gap-1.5">
              <RoleBadge name={member.role.name} kind={member.role.kind} />
              <UserStatusBadge status={member.status} />
            </div>
          </div>
        </header>
        <SectionNav label="Person sections" items={navigationFor(`/people/${member.id}`, context)} />
      </aside>
      <section className="flex min-w-0 flex-1 flex-col gap-6">{children}</section>
    </div>
  )
}

export default function MemberLayout({ params, children }: LayoutProps<"/people/[userId]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6 p-4 md:p-6 lg:flex-row">
          <Skeleton className="h-72 w-full lg:w-60" />
          <Skeleton className="h-96 flex-1" />
        </div>
      }
    >
      <MemberWorkspace params={params}>{children}</MemberWorkspace>
    </Suspense>
  )
}
