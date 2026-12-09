import "server-only"
import { arrayContains, asc, count, eq, inArray, ne, or } from "drizzle-orm"
import { canAssignRole, type Permission, type RoleGrant } from "@/config/roles"
import { db } from "@/server/db"
import { roles, users } from "@/server/db/schema"

/*
 * Filters users by the kind of their role with a subquery, so list queries do
 * not need to join the role table just to leave out client portal accounts.
 */
export const internalUser = inArray(users.roleId, db.select({ id: roles.id }).from(roles).where(ne(roles.kind, "client")))

export function usersWithRoleKind(kind: (typeof roles.kind.enumValues)[number]) {
  return inArray(users.roleId, db.select({ id: roles.id }).from(roles).where(eq(roles.kind, kind)))
}

export function usersWithPermission(permission: Permission) {
  return inArray(
    users.roleId,
    db
      .select({ id: roles.id })
      .from(roles)
      .where(or(eq(roles.kind, "super_admin"), arrayContains(roles.permissions, [permission]))),
  )
}

export async function listRoles() {
  return db
    .select({
      id: roles.id,
      name: roles.name,
      description: roles.description,
      kind: roles.kind,
      permissions: roles.permissions,
      isLocked: roles.isLocked,
      userCount: count(users.id),
    })
    .from(roles)
    .leftJoin(users, eq(users.roleId, roles.id))
    .groupBy(roles.id)
    .orderBy(asc(roles.isLocked), asc(roles.name))
}

export type RoleRow = Awaited<ReturnType<typeof listRoles>>[number]

export async function getRole(roleId: string) {
  const [role] = await db.select().from(roles).where(eq(roles.id, roleId)).limit(1)
  return role ?? null
}

export async function builtInRoleId(kind: "super_admin" | "client"): Promise<string> {
  const [role] = await db.select({ id: roles.id }).from(roles).where(eq(roles.kind, kind)).limit(1)
  if (!role) throw new Error(`The ${kind} role is missing. Run the database migrations.`)
  return role.id
}

export async function assignableRoles(actor: RoleGrant) {
  const rows = await db
    .select({ id: roles.id, name: roles.name, kind: roles.kind, permissions: roles.permissions })
    .from(roles)
    .where(ne(roles.kind, "client"))
    .orderBy(asc(roles.name))
  return rows.filter((role) => canAssignRole(actor, role))
}

export type AssignableRole = Awaited<ReturnType<typeof assignableRoles>>[number]
