import "server-only"
import { and, asc, desc, eq, exists, ne } from "drizzle-orm"
import type { Option, OptionParams, OptionResource } from "@/lib/options"
import { type CurrentUser, can } from "@/server/auth/session"
import { db } from "@/server/db"
import { clients, departments, designations, githubRepositories, projectCategories, projectMembers, projects, projectStages, roles, serviceCategories, tasks, users } from "@/server/db/schema"
import { isUuid, searchAcross } from "@/server/lib/query"
import { resolveProjectAccess } from "@/server/modules/projects/access"
import { isModuleEnabled } from "@/server/modules/settings/queries"

const LIMIT = 20

type Resolver = (query: string, params: OptionParams, user: CurrentUser) => Promise<Option[] | null>

const internalStaff = (user: CurrentUser) => user.role.kind !== "client" && user.role.kind !== "freelancer"

const resolvers: Record<OptionResource, Resolver> = {
  people: async (query, _params, user) => {
    if (!internalStaff(user)) return null
    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email, role: roles.name })
      .from(users)
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(and(ne(roles.kind, "client"), eq(users.status, "active"), searchAcross(query, [users.name, users.email])))
      .orderBy(asc(users.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name, description: `${row.role} · ${row.email}` }))
  },
  clients: async (query, _params, user) => {
    if (!can(user, "clients:read") && !can(user, "projects:create")) return null
    const rows = await db
      .select({ id: clients.id, name: clients.name })
      .from(clients)
      .where(and(ne(clients.status, "past"), searchAcross(query, [clients.name])))
      .orderBy(asc(clients.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  departments: async (query, _params, user) => {
    if (!can(user, "people:read")) return null
    const rows = await db.select().from(departments).where(searchAcross(query, [departments.name])).orderBy(asc(departments.name)).limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  designations: async (query, _params, user) => {
    if (!can(user, "people:read")) return null
    const rows = await db.select().from(designations).where(searchAcross(query, [designations.name])).orderBy(asc(designations.name)).limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  repositories: async (query, _params, user) => {
    if ((!can(user, "github:manage") && !can(user, "repositories:link")) || !(await isModuleEnabled("github"))) return null
    const rows = await db
      .select({ id: githubRepositories.id, fullName: githubRepositories.fullName, description: githubRepositories.description })
      .from(githubRepositories)
      .where(and(eq(githubRepositories.isArchived, false), searchAcross(query, [githubRepositories.fullName])))
      .orderBy(asc(githubRepositories.fullName))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.fullName, description: row.description ?? undefined }))
  },
  "project-categories": async (query, _params, user) => {
    if (user.role.kind === "client") return null
    const rows = await db.select().from(projectCategories).where(searchAcross(query, [projectCategories.name])).orderBy(asc(projectCategories.name)).limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  "project-stages": async (query, _params, user) => {
    if (user.role.kind === "client") return null
    const rows = await db.select().from(projectStages).where(searchAcross(query, [projectStages.name])).orderBy(asc(projectStages.name)).limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  projects: async (query, _params, user) => {
    if (!can(user, "finance:read")) return null
    const rows = await db
      .select({ id: projects.id, code: projects.code, name: projects.name, clientName: clients.name })
      .from(projects)
      .leftJoin(clients, eq(clients.id, projects.clientId))
      .where(searchAcross(query, [projects.name, projects.code, clients.name]))
      .orderBy(asc(projects.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name, description: [row.code, row.clientName].filter(Boolean).join(" · ") }))
  },
  "service-categories": async (query, _params, user) => {
    if (!can(user, "finance:read")) return null
    const rows = await db.select().from(serviceCategories).where(searchAcross(query, [serviceCategories.name])).orderBy(asc(serviceCategories.name)).limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name }))
  },
  "client-projects": async (query, params, user) => {
    if (!can(user, "finance:read") || !params.clientId || !isUuid(params.clientId)) return null
    const rows = await db
      .select({ id: projects.id, code: projects.code, name: projects.name })
      .from(projects)
      .where(and(eq(projects.clientId, params.clientId), searchAcross(query, [projects.name, projects.code])))
      .orderBy(asc(projects.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name, description: row.code }))
  },
  "project-members": async (query, params, user) => {
    if (!params.projectId || !isUuid(params.projectId)) return null
    const access = await resolveProjectAccess(user, params.projectId)
    if (!access?.canEditTasks) return null
    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(and(eq(projectMembers.projectId, params.projectId), searchAcross(query, [users.name, users.email])))
      .orderBy(asc(users.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name, description: row.email }))
  },
  "my-projects": async (query, _params, user) => {
    if (user.role.kind === "client") return null
    const canWorkOnAll = can(user, "projects:manage_all")
    const rows = await db
      .select({ id: projects.id, code: projects.code, name: projects.name })
      .from(projects)
      .where(
        and(
          canWorkOnAll
            ? undefined
            : exists(
                db
                  .select({ one: projectMembers.userId })
                  .from(projectMembers)
                  .where(and(eq(projectMembers.projectId, projects.id), eq(projectMembers.userId, user.id), ne(projectMembers.role, "viewer"))),
              ),
          searchAcross(query, [projects.name, projects.code]),
        ),
      )
      .orderBy(asc(projects.name))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: row.name, description: row.code }))
  },
  "project-tasks": async (query, params, user) => {
    if (!params.projectId || !isUuid(params.projectId)) return null
    const access = await resolveProjectAccess(user, params.projectId)
    if (!access?.canEditTasks) return null
    const number = /^\d+$/.test(query.trim()) ? Number(query.trim()) : null
    const rows = await db
      .select({ id: tasks.id, number: tasks.number, title: tasks.title, code: projects.code })
      .from(tasks)
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(and(eq(tasks.projectId, params.projectId), number !== null ? eq(tasks.number, number) : searchAcross(query, [tasks.title])))
      .orderBy(desc(tasks.updatedAt))
      .limit(LIMIT)
    return rows.map((row) => ({ value: row.id, label: `${row.code}-${row.number} ${row.title}` }))
  },
}

export function resolveOptions(resource: OptionResource, query: string, params: OptionParams, user: CurrentUser) {
  return resolvers[resource](query, params, user)
}
