"use server"

import { and, eq, ne } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import type { CurrentUser } from "@/server/auth/session"
import { db } from "@/server/db"
import { roles, users } from "@/server/db/schema"
import { action, formAction } from "@/server/lib/action"
import { AppError, forbiddenError, notFoundError } from "@/server/lib/errors"
import { recordAudit } from "@/server/services/audit"
import { getRole } from "./queries"
import { type RoleInput, roleIdSchema, roleSchema } from "./schema"

const COPY_SUFFIX = " (copy)"

function requireSuperAdmin(user: CurrentUser) {
  if (user.role.kind !== "super_admin") throw forbiddenError()
}

async function assertNameAvailable(name: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(and(eq(roles.name, name), exceptId ? ne(roles.id, exceptId) : undefined))
    .limit(1)
  if (existing) throw new AppError("Another role already has this name.", "CONFLICT")
}

async function requireEditableRole(roleId: string) {
  const role = await getRole(roleId)
  if (!role) throw notFoundError("Role")
  if (role.isLocked) throw new AppError(`The ${role.name} role is built in and cannot be changed.`, "FORBIDDEN")
  return role
}

function roleValues(input: RoleInput) {
  return { name: input.name, description: input.description ?? null, kind: input.kind, permissions: [...new Set(input.permissions)] }
}

function revalidateRoles() {
  revalidatePath("/settings/roles")
  revalidatePath("/people", "layout")
}

export const createRole = formAction({
  schema: roleSchema,
  handler: async (input, { user }) => {
    requireSuperAdmin(user)
    await assertNameAvailable(input.name)
    const [created] = await db.insert(roles).values(roleValues(input)).returning({ id: roles.id })
    await recordAudit({ actorId: user.id, action: "role.created", entityType: "role", entityId: created.id, metadata: { name: input.name } })
    revalidateRoles()
    return { id: created.id }
  },
})

const updateRoleSchema = roleSchema.safeExtend(roleIdSchema.shape)

export const updateRole = formAction({
  schema: updateRoleSchema,
  handler: async ({ roleId, ...input }, { user }) => {
    requireSuperAdmin(user)
    const role = await requireEditableRole(roleId)
    await assertNameAvailable(input.name, roleId)
    await db.update(roles).set(roleValues(input)).where(eq(roles.id, roleId))
    const added = input.permissions.filter((permission) => !role.permissions.includes(permission))
    const removed = role.permissions.filter((permission) => !input.permissions.includes(permission))
    await recordAudit({
      actorId: user.id,
      action: "role.updated",
      entityType: "role",
      entityId: roleId,
      metadata: { name: input.name, previousName: role.name, added, removed },
    })
    revalidateRoles()
    return { id: roleId }
  },
})

export const duplicateRole = action({
  schema: roleIdSchema,
  handler: async ({ roleId }, { user }) => {
    requireSuperAdmin(user)
    const role = await getRole(roleId)
    if (!role || role.kind === "super_admin" || role.kind === "client") throw new AppError("Only team member and freelancer roles can be duplicated.")
    const taken = new Set((await db.select({ name: roles.name }).from(roles)).map((row) => row.name))
    let name = `${role.name}${COPY_SUFFIX}`.slice(0, 60)
    for (let attempt = 2; taken.has(name); attempt++) name = `${role.name} (copy ${attempt})`.slice(0, 60)
    const [created] = await db
      .insert(roles)
      .values({ name, description: role.description, kind: role.kind, permissions: role.permissions })
      .returning({ id: roles.id })
    await recordAudit({ actorId: user.id, action: "role.created", entityType: "role", entityId: created.id, metadata: { name, copiedFrom: role.name } })
    revalidateRoles()
    return { id: created.id }
  },
})

export const deleteRole = action({
  schema: roleIdSchema,
  handler: async ({ roleId }, { user }) => {
    requireSuperAdmin(user)
    const role = await requireEditableRole(roleId)
    const [assigned] = await db.select({ id: users.id }).from(users).where(eq(users.roleId, roleId)).limit(1)
    if (assigned) throw new AppError(`People still have the ${role.name} role. Give them another role first.`, "CONFLICT")
    await db.delete(roles).where(eq(roles.id, roleId))
    await recordAudit({ actorId: user.id, action: "role.deleted", entityType: "role", entityId: roleId, metadata: { name: role.name } })
    revalidateRoles()
    return undefined
  },
})
