import "server-only"
import { notFound } from "next/navigation"
import { cache } from "react"
import { isAssignableRole } from "@/config/roles"
import { can, requirePermission } from "@/server/auth/session"
import { getMember } from "./queries"

export const loadMemberContext = cache(async (userId: string) => {
  const user = await requirePermission("people:read")
  const member = await getMember(userId)
  if (!member) notFound()
  const isSelf = member.id === user.id
  return {
    user,
    member,
    isSelf,
    canEdit: can(user, "people:write") && isAssignableRole(user.role, member.role),
    canViewTime: isSelf || can(user, "time:read_all"),
    canViewLetters: can(user, "letters:manage"),
    canViewRecord: can(user, "audit:read"),
  }
})

export type MemberContext = Awaited<ReturnType<typeof loadMemberContext>>
