import "server-only"
import { and, eq, ne } from "drizzle-orm"
import { type CurrentUser, can } from "@/server/auth/session"
import { db } from "@/server/db"
import { memberProfiles, users } from "@/server/db/schema"
import { internalUser, usersWithPermission } from "@/server/modules/roles/queries"

/*
 * Requests go to the reporting manager while they are an active team member;
 * otherwise everyone who can manage leave is asked, so no request is left
 * without someone to decide it.
 */
export async function approverIdsFor(userId: string): Promise<string[]> {
  const [manager] = await db
    .select({ id: users.id })
    .from(memberProfiles)
    .innerJoin(users, eq(users.id, memberProfiles.managerId))
    .where(and(eq(memberProfiles.userId, userId), eq(users.status, "active"), ne(users.id, userId), internalUser))
    .limit(1)
  if (manager) return [manager.id]

  const managers = await db
    .select({ id: users.id })
    .from(users)
    .where(and(usersWithPermission("leave:manage"), eq(users.status, "active"), ne(users.id, userId)))
  return managers.map((row) => row.id)
}

export function canDecideLeave(user: CurrentUser, request: { userId: string; managerId: string | null }): boolean {
  if (request.userId === user.id) return false
  return request.managerId === user.id || can(user, "leave:manage")
}
