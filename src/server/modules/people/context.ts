import "server-only"
import { notFound } from "next/navigation"
import { cache } from "react"
import { canAssignRole } from "@/config/roles"
import { can, requirePermission } from "@/server/auth/session"
import { isModuleEnabled } from "@/server/modules/settings/queries"
import { getMember } from "./queries"

export const loadMemberContext = cache(async (userId: string) => {
  const user = await requirePermission("people:read")
  const member = await getMember(userId)
  if (!member) notFound()
  const isSelf = member.id === user.id
  const leaveEnabled = await isModuleEnabled("leave")
  const canManageLeave = leaveEnabled && can(user, "leave:manage")
  return {
    user,
    member,
    isSelf,
    canEdit: can(user, "people:write") && canAssignRole(user.role, member.role),
    canViewTime: isSelf || can(user, "time:read_all"),
    canViewLetters: can(user, "letters:manage"),
    canViewRecord: can(user, "audit:read"),
    canViewLeave: leaveEnabled && (isSelf || canManageLeave || member.profile?.manager?.id === user.id),
    canAdjustLeave: canManageLeave && !isSelf && canAssignRole(user.role, member.role),
  }
})

export type MemberContext = Awaited<ReturnType<typeof loadMemberContext>>
