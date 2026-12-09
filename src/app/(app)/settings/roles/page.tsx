import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/layout/page-header"
import { NewRoleButton, RolesList } from "@/components/roles/roles-list"
import { Skeleton } from "@/components/ui/skeleton"
import { requireSuperAdmin } from "@/server/auth/session"
import { listRoles } from "@/server/modules/roles/queries"

export const metadata: Metadata = { title: "Roles" }

async function Roles() {
  await requireSuperAdmin()
  return <RolesList roles={await listRoles()} />
}

export default function RolesPage() {
  return (
    <PageHeader
      title="Roles"
      subtitle="Decide what each role can see and do. Super Admin and Client are built in; every other role can be renamed, changed, copied or removed."
      actions={<NewRoleButton />}
      className="max-w-4xl"
    >
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Roles />
      </Suspense>
    </PageHeader>
  )
}
