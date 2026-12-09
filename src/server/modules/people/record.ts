import "server-only"
import { and, asc, count, desc, eq, gte, inArray, lt, or, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import type { CurrentUser } from "@/server/auth/session"
import { can } from "@/server/auth/session"
import { db } from "@/server/db"
import {
  auditLogs,
  boardColumns,
  githubAccessGrants,
  githubRepositories,
  projectMembers,
  projects,
  taskAssignees,
  tasks,
  timeEntries,
  userSessions,
  users,
} from "@/server/db/schema"

const RECORD_LIMIT = 50
const OPEN_CARD_LIMIT = 50
const minutesSum = sql<number>`cast(coalesce(sum(${timeEntries.minutes}), 0) as integer)`
const viewerMemberships = alias(projectMembers, "viewer_membership")

/*
 * People with people:read can open any profile, but project names are only
 * listed when the viewer could open those projects themselves.
 */
function visibleProjects(viewer: CurrentUser) {
  if (can(viewer, "projects:read_all")) return undefined
  return inArray(
    projects.id,
    db.select({ id: viewerMemberships.projectId }).from(viewerMemberships).where(eq(viewerMemberships.userId, viewer.id)),
  )
}

function monthRange(month: string) {
  const start = `${month}-01`
  const [year, monthNumber] = month.split("-").map(Number)
  const next = monthNumber === 12 ? `${year + 1}-01-01` : `${year}-${String(monthNumber + 1).padStart(2, "0")}-01`
  return { start, next }
}

export async function memberSummary(viewer: CurrentUser, userId: string, month: string) {
  const { start, next } = monthRange(month)
  const [[projectCount], [openCards], [time], [lastSeen]] = await Promise.all([
    db
      .select({ value: count() })
      .from(projectMembers)
      .innerJoin(projects, eq(projects.id, projectMembers.projectId))
      .where(and(eq(projectMembers.userId, userId), inArray(projects.status, ["planning", "in_progress", "on_hold"]), visibleProjects(viewer))),
    db
      .select({ value: count() })
      .from(taskAssignees)
      .innerJoin(tasks, eq(tasks.id, taskAssignees.taskId))
      .innerJoin(boardColumns, eq(boardColumns.id, tasks.columnId))
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(and(eq(taskAssignees.userId, userId), eq(boardColumns.isDone, false), visibleProjects(viewer))),
    db
      .select({ minutes: minutesSum })
      .from(timeEntries)
      .where(and(eq(timeEntries.userId, userId), gte(timeEntries.workDate, start), lt(timeEntries.workDate, next))),
    db.select({ at: sql<Date | null>`max(${userSessions.lastUsedAt})` }).from(userSessions).where(eq(userSessions.userId, userId)),
  ])
  return {
    activeProjects: projectCount?.value ?? 0,
    openCards: openCards?.value ?? 0,
    minutesThisMonth: time?.minutes ?? 0,
    lastActiveAt: lastSeen?.at ? new Date(lastSeen.at) : null,
  }
}

export async function memberWork(viewer: CurrentUser, userId: string) {
  const [memberships, cards] = await Promise.all([
    db
      .select({ id: projects.id, code: projects.code, name: projects.name, status: projects.status, role: projectMembers.role, joinedAt: projectMembers.createdAt })
      .from(projectMembers)
      .innerJoin(projects, eq(projects.id, projectMembers.projectId))
      .where(and(eq(projectMembers.userId, userId), visibleProjects(viewer)))
      .orderBy(asc(projects.name)),
    db
      .select({
        id: tasks.id,
        number: tasks.number,
        title: tasks.title,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        columnName: boardColumns.name,
        projectId: projects.id,
        projectCode: projects.code,
      })
      .from(taskAssignees)
      .innerJoin(tasks, eq(tasks.id, taskAssignees.taskId))
      .innerJoin(boardColumns, eq(boardColumns.id, tasks.columnId))
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(and(eq(taskAssignees.userId, userId), eq(boardColumns.isDone, false), visibleProjects(viewer)))
      .orderBy(sql`${tasks.dueDate} asc nulls last`, desc(tasks.updatedAt))
      .limit(OPEN_CARD_LIMIT),
  ])
  return { memberships, cards }
}

export type MemberWork = Awaited<ReturnType<typeof memberWork>>

export async function memberMonthTime(userId: string, month: string) {
  const { start, next } = monthRange(month)
  const inMonth = and(eq(timeEntries.userId, userId), gte(timeEntries.workDate, start), lt(timeEntries.workDate, next))
  const [byProject, entries] = await Promise.all([
    db
      .select({
        projectId: projects.id,
        code: projects.code,
        name: projects.name,
        minutes: minutesSum,
        billableMinutes: sql<number>`cast(coalesce(sum(${timeEntries.minutes}) filter (where ${timeEntries.billable}), 0) as integer)`,
      })
      .from(timeEntries)
      .innerJoin(projects, eq(projects.id, timeEntries.projectId))
      .where(inMonth)
      .groupBy(projects.id, projects.code, projects.name)
      .orderBy(desc(minutesSum)),
    db
      .select({
        id: timeEntries.id,
        workDate: timeEntries.workDate,
        minutes: timeEntries.minutes,
        note: timeEntries.note,
        billable: timeEntries.billable,
        projectCode: projects.code,
        taskNumber: tasks.number,
        taskTitle: tasks.title,
      })
      .from(timeEntries)
      .innerJoin(projects, eq(projects.id, timeEntries.projectId))
      .leftJoin(tasks, eq(tasks.id, timeEntries.taskId))
      .where(inMonth)
      .orderBy(desc(timeEntries.workDate), desc(timeEntries.createdAt)),
  ])
  return {
    byProject,
    entries,
    totalMinutes: byProject.reduce((total, row) => total + row.minutes, 0),
    billableMinutes: byProject.reduce((total, row) => total + row.billableMinutes, 0),
  }
}

export type MemberMonthTime = Awaited<ReturnType<typeof memberMonthTime>>

export async function memberGithubAccess(userId: string) {
  return db
    .select({
      repository: githubRepositories.fullName,
      url: githubRepositories.htmlUrl,
      permission: githubAccessGrants.permission,
      status: githubAccessGrants.status,
      error: githubAccessGrants.error,
    })
    .from(githubAccessGrants)
    .innerJoin(githubRepositories, eq(githubRepositories.id, githubAccessGrants.repositoryId))
    .where(eq(githubAccessGrants.userId, userId))
    .orderBy(asc(githubRepositories.fullName))
}

export type MemberGithubAccess = Awaited<ReturnType<typeof memberGithubAccess>>

/*
 * The record lists what was done to this person's account and what they did
 * themselves, newest first.
 */
export async function memberRecord(userId: string) {
  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      createdAt: auditLogs.createdAt,
      ipAddress: auditLogs.ipAddress,
      actorId: auditLogs.actorId,
      actorName: users.name,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(or(and(eq(auditLogs.entityType, "user"), eq(auditLogs.entityId, userId)), eq(auditLogs.actorId, userId)))
    .orderBy(desc(auditLogs.createdAt))
    .limit(RECORD_LIMIT)
}

export type MemberRecordEntry = Awaited<ReturnType<typeof memberRecord>>[number]
