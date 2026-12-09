import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { MemberForm } from "@/components/people/member-form"
import { Skeleton } from "@/components/ui/skeleton"
import { INTERNAL_ROLES, isAssignableRole } from "@/config/roles"
import { loadMemberContext } from "@/server/modules/people/context"
import type { MemberDetail } from "@/server/modules/people/queries"

export const metadata: Metadata = { title: "Details" }

function toDefaults(member: MemberDetail) {
  const profile = member.profile
  const asOption = (value: { id: string; name: string } | null | undefined) => (value ? { value: value.id, label: value.name } : null)
  return {
    userId: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
    engagementType: profile?.engagementType ?? "permanent",
    employeeCode: profile?.employeeCode ?? null,
    phone: profile?.phone ?? null,
    department: asOption(profile?.department),
    designation: asOption(profile?.designation),
    manager: asOption(profile?.manager),
    joinedOn: profile?.joinedOn ?? null,
    engagementEndsOn: profile?.engagementEndsOn ?? null,
    accessExpiresOn: member.accessExpiresAt ? member.accessExpiresAt.toISOString().slice(0, 10) : null,
  }
}

async function MemberDetails({ params }: { params: PageProps<"/people/[userId]/details">["params"] }) {
  const { userId } = await params
  const { user, member, canEdit } = await loadMemberContext(userId)
  if (!canEdit) notFound()
  return <MemberForm defaults={toDefaults(member)} assignableRoles={INTERNAL_ROLES.filter((role) => isAssignableRole(user.role, role))} />
}

export default function MemberDetailsPage({ params }: PageProps<"/people/[userId]/details">) {
  return (
    <>
      <SectionHeading title="Details" description="Role, employment and contact details." />
      <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
        <MemberDetails params={params} />
      </Suspense>
    </>
  )
}
