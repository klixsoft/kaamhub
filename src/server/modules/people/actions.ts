"use server"

import { eq } from "drizzle-orm"
import { after } from "next/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/server/db"
import { memberProfiles, users } from "@/server/db/schema"
import { action, formAction } from "@/server/lib/action"
import { AppError } from "@/server/lib/errors"
import { logger } from "@/server/lib/logger"
import { recordAudit } from "@/server/services/audit"
import { syncUserGithubAccess } from "@/server/modules/github/access-sync"
import { assertAnotherSuperAdmin, requireAssignableRole, requireManageableMember } from "@/server/modules/roles/service"
import { createAccount, revokeAllSessions, sendInvitation } from "./accounts"
import { type MemberInput, memberSchema, memberStatusSchema } from "./schema"

function profileValues(input: MemberInput) {
  return {
    employeeCode: input.employeeCode ?? null,
    phone: input.phone ?? null,
    engagementType: input.engagementType,
    departmentId: input.departmentId ?? null,
    designationId: input.designationId ?? null,
    managerId: input.managerId ?? null,
    joinedOn: input.joinedOn ?? null,
    engagementEndsOn: input.engagementEndsOn ?? null,
  }
}

type AssignedRole = Awaited<ReturnType<typeof requireAssignableRole>>

function accessExpiry(input: MemberInput, role: AssignedRole): Date | null {
  return role.kind === "freelancer" && input.accessExpiresOn ? new Date(`${input.accessExpiresOn}T23:59:59`) : null
}

function assertEngagementMatchesRole(input: MemberInput, role: AssignedRole) {
  if (role.kind === "freelancer" && input.engagementType !== "freelancer") {
    throw new AppError(`People with the ${role.name} role must use the Freelancer engagement type.`)
  }
}

async function assertEmployeeCodeAvailable(code: string | null | undefined, userId?: string) {
  if (!code) return
  const existing = await db.query.memberProfiles.findFirst({
    where: (table, { eq: equals }) => equals(table.employeeCode, code),
    columns: { userId: true },
  })
  if (existing && existing.userId !== userId) throw new AppError("This employee code is already in use.", "CONFLICT")
}

export const inviteMember = formAction({
  schema: memberSchema,
  permission: "people:write",
  handler: async (input, { user }) => {
    const role = await requireAssignableRole(user, input.roleId)
    assertEngagementMatchesRole(input, role)
    await assertEmployeeCodeAvailable(input.employeeCode)

    const account = await createAccount({ name: input.name, email: input.email, roleId: role.id, accessExpiresAt: accessExpiry(input, role) })
    await db.insert(memberProfiles).values({ userId: account.id, ...profileValues(input) })

    after(async () => {
      try {
        await sendInvitation(account.id)
      } catch (error) {
        logger.error("Failed to send invitation email", { error, userId: account.id })
      }
    })
    await recordAudit({ actorId: user.id, action: "member.invited", entityType: "user", entityId: account.id, metadata: { role: role.name } })
    revalidatePath("/people")
    return { id: account.id }
  },
})

const updateMemberSchema = memberSchema.safeExtend({ userId: z.string().min(1) })

export const updateMember = formAction({
  schema: updateMemberSchema,
  permission: "people:write",
  handler: async ({ userId, ...input }, { user }) => {
    const target = await requireManageableMember(user, userId)
    const role = await requireAssignableRole(user, input.roleId)
    const roleChanged = target.roleId !== role.id
    if (userId === user.id && roleChanged) throw new AppError("You cannot change your own role.", "FORBIDDEN")
    if (roleChanged && target.kind === "super_admin" && role.kind !== "super_admin") await assertAnotherSuperAdmin(userId)
    assertEngagementMatchesRole(input, role)
    await assertEmployeeCodeAvailable(input.employeeCode, userId)

    await db.transaction(async (tx) => {
      await tx.update(users).set({ name: input.name, roleId: role.id, accessExpiresAt: accessExpiry(input, role) }).where(eq(users.id, userId))
      await tx
        .insert(memberProfiles)
        .values({ userId, ...profileValues(input) })
        .onConflictDoUpdate({ target: memberProfiles.userId, set: profileValues(input) })
    })

    if (roleChanged) after(() => syncUserGithubAccess(userId))
    await recordAudit({ actorId: user.id, action: "member.updated", entityType: "user", entityId: userId, metadata: roleChanged ? { role: role.name } : undefined })
    revalidatePath("/people")
    revalidatePath(`/people/${userId}`, "layout")
    return { id: userId }
  },
})

export const setMemberStatus = action({
  schema: memberStatusSchema,
  permission: "people:write",
  handler: async ({ userId, status }, { user }) => {
    if (userId === user.id) throw new AppError("You cannot change your own status.", "FORBIDDEN")
    const target = await requireManageableMember(user, userId)
    if (status === "inactive" && target.kind === "super_admin") await assertAnotherSuperAdmin(userId)

    await db.update(users).set({ status }).where(eq(users.id, userId))
    if (status === "inactive") await revokeAllSessions(userId)
    after(() => syncUserGithubAccess(userId))

    await recordAudit({ actorId: user.id, action: `member.${status === "active" ? "activated" : "deactivated"}`, entityType: "user", entityId: userId })
    revalidatePath("/people")
    revalidatePath(`/people/${userId}`, "layout")
    return undefined
  },
})

export const resendInvitation = action({
  schema: z.object({ userId: z.string().min(1) }),
  permission: "people:write",
  handler: async ({ userId }, { user }) => {
    const target = await requireManageableMember(user, userId)
    if (target.status !== "active") throw new AppError("Activate this account before sending an invitation.")
    await sendInvitation(userId)
    await recordAudit({ actorId: user.id, action: "member.invitation_sent", entityType: "user", entityId: userId })
    return undefined
  },
})

export const endMemberSessions = action({
  schema: z.object({ userId: z.string().min(1) }),
  permission: "people:write",
  handler: async ({ userId }, { user }) => {
    if (userId === user.id) throw new AppError("Use your profile to sign out your own devices.", "FORBIDDEN")
    await requireManageableMember(user, userId)

    await revokeAllSessions(userId)
    await recordAudit({ actorId: user.id, action: "member.signed_out_everywhere", entityType: "user", entityId: userId })
    revalidatePath(`/people/${userId}`, "layout")
    return undefined
  },
})
