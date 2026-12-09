"use server"

import { and, eq, ne } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { todayIso } from "@/lib/dates"
import { formatDays, leaveDaysFor } from "@/lib/leave-days"
import { formatDate } from "@/lib/format"
import { db } from "@/server/db"
import { holidays, leaveAdjustments, leaveRequests, leaveTypes } from "@/server/db/schema"
import { action, formAction } from "@/server/lib/action"
import { AppError, forbiddenError, notFoundError } from "@/server/lib/errors"
import { notify } from "@/server/modules/notifications/service"
import { requireManageableMember } from "@/server/modules/roles/service"
import { saveSettings } from "@/server/modules/settings/service"
import { recordAudit } from "@/server/services/audit"
import { leaveBalances, leaveCalendar, leaveRequestForDecision, overlappingRequest } from "./queries"
import {
  holidayIdSchema,
  holidaySchema,
  leaveAdjustmentSchema,
  leaveDecisionSchema,
  leaveRequestIdSchema,
  leaveRequestSchema,
  leaveTypeIdSchema,
  leaveTypeSchema,
  workWeekSchema,
} from "./schema"
import { approverIdsFor, canDecideLeave } from "./service"

function revalidateLeave() {
  revalidatePath("/leave", "layout")
  revalidatePath("/attendance", "layout")
  revalidatePath("/people", "layout")
}

function describeDates(startDate: string, endDate: string): string {
  return startDate === endDate ? formatDate(startDate) : `${formatDate(startDate)} to ${formatDate(endDate)}`
}

export const requestLeave = formAction({
  schema: leaveRequestSchema,
  permission: "dashboard:view",
  module: "leave",
  handler: async (input, { user }) => {
    const [type] = await db.select({ name: leaveTypes.name, isActive: leaveTypes.isActive }).from(leaveTypes).where(eq(leaveTypes.id, input.leaveTypeId)).limit(1)
    if (!type?.isActive) throw new AppError("Choose a leave type that is in use.")

    const days = leaveDaysFor(input, await leaveCalendar(input.startDate, input.endDate))
    if (days === 0) throw new AppError("Those dates are all weekends or holidays, so there is nothing to request.")
    if (await overlappingRequest(user.id, input.startDate, input.endDate)) throw new AppError("You already have leave requested for some of these days.", "CONFLICT")

    const [balance] = await leaveBalances(user.id, Number(input.startDate.slice(0, 4)), input.leaveTypeId)
    if (balance?.available !== null && balance?.available !== undefined && days > balance.available) {
      throw new AppError(`This request needs ${formatDays(days)} but only ${formatDays(Math.max(balance.available, 0))} of ${type.name} are left.`)
    }

    const [created] = await db
      .insert(leaveRequests)
      .values({ userId: user.id, leaveTypeId: input.leaveTypeId, startDate: input.startDate, endDate: input.endDate, dayPart: input.dayPart, days, reason: input.reason })
      .returning({ id: leaveRequests.id })

    await notify(await approverIdsFor(user.id), {
      kind: "leave_request",
      title: `${user.name} requested ${formatDays(days)} of ${type.name}`,
      body: [describeDates(input.startDate, input.endDate), input.reason].filter(Boolean).join("\n"),
      url: "/leave/approvals",
      actorId: user.id,
      email: true,
    })
    await recordAudit({ actorId: user.id, action: "leave.requested", entityType: "leave_request", entityId: created.id, metadata: { days, leaveType: type.name } })
    revalidateLeave()
    return created
  },
})

export const cancelLeave = action({
  schema: leaveRequestIdSchema,
  permission: "dashboard:view",
  module: "leave",
  handler: async ({ requestId }, { user }) => {
    const request = await leaveRequestForDecision(requestId)
    if (!request || request.userId !== user.id) throw notFoundError("Leave request")
    if (request.status !== "pending" && request.status !== "approved") throw new AppError("Only waiting or approved leave can be cancelled.")
    if (request.status === "approved" && request.startDate <= todayIso()) throw new AppError("Approved leave can only be cancelled before it starts. Ask your manager or HR to adjust it.")

    const [updated] = await db
      .update(leaveRequests)
      .set({ status: "cancelled" })
      .where(and(eq(leaveRequests.id, requestId), eq(leaveRequests.status, request.status)))
      .returning({ id: leaveRequests.id })
    if (!updated) throw new AppError("This request changed while you were looking at it. Reload and try again.", "CONFLICT")

    if (request.status === "approved") {
      await notify(await approverIdsFor(user.id), {
        kind: "leave_update",
        title: `${user.name} cancelled approved ${request.leaveType}`,
        body: describeDates(request.startDate, request.endDate),
        url: "/leave/calendar",
        actorId: user.id,
      })
    }
    await recordAudit({ actorId: user.id, action: "leave.cancelled", entityType: "leave_request", entityId: requestId })
    revalidateLeave()
    return undefined
  },
})

export const decideLeave = action({
  schema: leaveDecisionSchema,
  permission: "dashboard:view",
  module: "leave",
  handler: async ({ requestId, decision, note }, { user }) => {
    const request = await leaveRequestForDecision(requestId)
    if (!request) throw notFoundError("Leave request")
    if (!canDecideLeave(user, request)) throw forbiddenError()
    if (request.status !== "pending") throw new AppError("This request has already been decided or cancelled.", "CONFLICT")
    if (decision === "rejected" && !note) throw new AppError("Add a short note so they know why the request was declined.")

    const [updated] = await db
      .update(leaveRequests)
      .set({ status: decision, decidedById: user.id, decidedAt: new Date(), decisionNote: note })
      .where(and(eq(leaveRequests.id, requestId), eq(leaveRequests.status, "pending")))
      .returning({ id: leaveRequests.id })
    if (!updated) throw new AppError("This request changed while you were looking at it. Reload and try again.", "CONFLICT")

    await notify([request.userId], {
      kind: "leave_update",
      title: `${user.name} ${decision === "approved" ? "approved" : "declined"} your ${request.leaveType}`,
      body: [describeDates(request.startDate, request.endDate), note].filter(Boolean).join("\n"),
      url: "/leave",
      actorId: user.id,
      email: true,
    })
    await recordAudit({ actorId: user.id, action: `leave.${decision}`, entityType: "leave_request", entityId: requestId, metadata: { userId: request.userId } })
    revalidateLeave()
    return undefined
  },
})

export const saveLeaveType = formAction({
  schema: leaveTypeSchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ leaveTypeId, ...values }, { user }) => {
    const [duplicate] = await db
      .select({ id: leaveTypes.id })
      .from(leaveTypes)
      .where(and(eq(leaveTypes.name, values.name), leaveTypeId ? ne(leaveTypes.id, leaveTypeId) : undefined))
      .limit(1)
    if (duplicate) throw new AppError("Another leave type already has this name.", "CONFLICT")

    const [saved] = leaveTypeId
      ? await db.update(leaveTypes).set(values).where(eq(leaveTypes.id, leaveTypeId)).returning({ id: leaveTypes.id })
      : await db.insert(leaveTypes).values(values).returning({ id: leaveTypes.id })
    if (!saved) throw notFoundError("Leave type")

    await recordAudit({ actorId: user.id, action: leaveTypeId ? "leave_type.updated" : "leave_type.created", entityType: "leave_type", entityId: saved.id, metadata: values })
    revalidateLeave()
    return saved
  },
})

export const deleteLeaveType = action({
  schema: leaveTypeIdSchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ leaveTypeId }, { user }) => {
    const [used] = await db.select({ id: leaveRequests.id }).from(leaveRequests).where(eq(leaveRequests.leaveTypeId, leaveTypeId)).limit(1)
    if (used) throw new AppError("This leave type has requests, so it cannot be deleted. Turn it off instead to stop new requests.", "CONFLICT")
    const [deleted] = await db.delete(leaveTypes).where(eq(leaveTypes.id, leaveTypeId)).returning({ name: leaveTypes.name })
    if (!deleted) throw notFoundError("Leave type")
    await recordAudit({ actorId: user.id, action: "leave_type.deleted", entityType: "leave_type", entityId: leaveTypeId, metadata: { name: deleted.name } })
    revalidateLeave()
    return undefined
  },
})

export const addHoliday = formAction({
  schema: holidaySchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ date, name }, { user }) => {
    const [created] = await db.insert(holidays).values({ date, name }).onConflictDoNothing().returning({ id: holidays.id })
    if (!created) throw new AppError(`${formatDate(date)} is already a holiday.`, "CONFLICT")
    await recordAudit({ actorId: user.id, action: "holiday.added", entityType: "holiday", entityId: created.id, metadata: { date, name } })
    revalidateLeave()
    return created
  },
})

export const removeHoliday = action({
  schema: holidayIdSchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ holidayId }, { user }) => {
    const [deleted] = await db.delete(holidays).where(eq(holidays.id, holidayId)).returning({ date: holidays.date, name: holidays.name })
    if (!deleted) throw notFoundError("Holiday")
    await recordAudit({ actorId: user.id, action: "holiday.removed", entityType: "holiday", entityId: holidayId, metadata: deleted })
    revalidateLeave()
    return undefined
  },
})

export const saveWorkWeek = formAction({
  schema: workWeekSchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ workDays }, { user }) => {
    const sorted = [...new Set(workDays)].sort()
    await saveSettings("leave", { workDays: sorted })
    await recordAudit({ actorId: user.id, action: "settings.work_week_updated", entityType: "settings", entityId: "leave", metadata: { workDays: sorted } })
    revalidateLeave()
    return undefined
  },
})

export const adjustLeaveBalance = formAction({
  schema: leaveAdjustmentSchema,
  permission: "leave:manage",
  module: "leave",
  handler: async ({ userId, leaveTypeId, year, days, reason }, { user }) => {
    if (userId === user.id) throw new AppError("Ask someone else who manages leave to adjust your own balance.")
    await requireManageableMember(user, userId)
    const [type] = await db.select({ name: leaveTypes.name }).from(leaveTypes).where(eq(leaveTypes.id, leaveTypeId)).limit(1)
    if (!type) throw notFoundError("Leave type")
    const [created] = await db.insert(leaveAdjustments).values({ userId, leaveTypeId, year, days, reason, createdById: user.id }).returning({ id: leaveAdjustments.id })
    await recordAudit({ actorId: user.id, action: "leave.balance_adjusted", entityType: "user", entityId: userId, metadata: { leaveType: type.name, year, days, reason } })
    revalidateLeave()
    return created
  },
})
