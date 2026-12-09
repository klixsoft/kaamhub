import "server-only"
import { and, count, eq, ne } from "drizzle-orm"
import { canAssignRole } from "@/config/roles"
import type { CurrentUser } from "@/server/auth/session"
import { db } from "@/server/db"
import { roles, users } from "@/server/db/schema"
import { AppError, forbiddenError, notFoundError } from "@/server/lib/errors"
import { getRole } from "./queries"

async function userWithRole(userId: string) {
  const [row] = await db
    .select({ id: users.id, status: users.status, roleId: roles.id, kind: roles.kind, permissions: roles.permissions })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(eq(users.id, userId))
    .limit(1)
  return row ?? null
}

/*
 * Managing an account is allowed only when the actor could have given that
 * person their current role, so nobody can edit or lock out someone with
 * more access than themselves.
 */
export async function requireManageableMember(actor: CurrentUser, userId: string) {
  const target = await userWithRole(userId)
  if (!target || target.kind === "client") throw notFoundError("Member")
  if (!canAssignRole(actor.role, target)) throw forbiddenError()
  return target
}

export async function requireAssignableRole(actor: CurrentUser, roleId: string) {
  const role = await getRole(roleId)
  if (!role || role.kind === "client") throw new AppError("Choose a valid role.")
  if (!canAssignRole(actor.role, role)) throw forbiddenError()
  return role
}

export async function assertAnotherSuperAdmin(userId: string): Promise<void> {
  const [row] = await db
    .select({ value: count() })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(and(eq(roles.kind, "super_admin"), eq(users.status, "active"), ne(users.id, userId)))
  if ((row?.value ?? 0) === 0) throw new AppError("Nexus needs at least one active Super Admin. Make someone else a Super Admin first.", "CONFLICT")
}
