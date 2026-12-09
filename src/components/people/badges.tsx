import { Badge } from "@/components/ui/badge"
import { USER_STATUS_LABELS, type UserStatus } from "@/config/domain"
import type { RoleKind } from "@/config/roles"

export function RoleBadge({ name, kind }: { name: string; kind: RoleKind }) {
  return <Badge variant={kind === "freelancer" ? "outline" : "secondary"}>{name}</Badge>
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant={status === "active" ? "outline" : "destructive"}>
      <span aria-hidden className={status === "active" ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-current"} />
      {USER_STATUS_LABELS[status]}
    </Badge>
  )
}
