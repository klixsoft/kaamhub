/*
 * Roles are stored in the database and edited by Super Admins. Behaviour that
 * cannot be expressed as a permission depends on the role's kind instead:
 * super_admin has every permission, client uses the client portal, and
 * freelancer accounts can have an access expiry date.
 */
export const ROLE_KINDS = ["super_admin", "member", "freelancer", "client"] as const

export type RoleKind = (typeof ROLE_KINDS)[number]

export const ROLE_KIND_LABELS: Record<RoleKind, string> = {
  super_admin: "Super Admin",
  member: "Team member",
  freelancer: "Freelancer",
  client: "Client",
}

export const EDITABLE_ROLE_KINDS = ["member", "freelancer"] as const satisfies readonly RoleKind[]

export type EditableRoleKind = (typeof EDITABLE_ROLE_KINDS)[number]

export const PROJECT_ROLES = ["manager", "member", "viewer"] as const

export type ProjectRole = (typeof PROJECT_ROLES)[number]

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  manager: "Manager",
  member: "Member",
  viewer: "Viewer",
}

export const PERMISSIONS = [
  "dashboard:view",
  "people:read",
  "people:write",
  "letters:manage",
  "time:read_all",
  "leave:manage",
  "clients:read",
  "clients:write",
  "projects:read_all",
  "projects:create",
  "projects:manage_all",
  "repositories:link",
  "finance:read",
  "finance:write",
  "settings:manage",
  "github:manage",
  "audit:read",
  "system:update",
] as const

export type Permission = (typeof PERMISSIONS)[number]

export interface PermissionGroup {
  label: string
  permissions: { key: Permission; label: string; description: string }[]
}

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    label: "Workspace",
    permissions: [{ key: "dashboard:view", label: "Dashboard and timesheets", description: "See the dashboard and log their own time." }],
  },
  {
    label: "People",
    permissions: [
      { key: "people:read", label: "View people", description: "Open the people list and each person's profile." },
      { key: "people:write", label: "Manage people", description: "Invite people, edit their details, change roles and deactivate accounts." },
      { key: "letters:manage", label: "Manage letters", description: "Issue, revoke and email letters, and edit letter templates." },
      { key: "time:read_all", label: "View everyone's time", description: "See time logged by anyone, not only their own." },
      {
        key: "leave:manage",
        label: "Manage leave and attendance",
        description: "Set leave types, holidays and the work week, adjust balances, decide any request, and see everyone's leave and attendance.",
      },
    ],
  },
  {
    label: "Clients",
    permissions: [
      { key: "clients:read", label: "View clients", description: "Open the client list and client details." },
      { key: "clients:write", label: "Manage clients", description: "Add and edit clients and their portal contacts." },
    ],
  },
  {
    label: "Projects",
    permissions: [
      { key: "projects:read_all", label: "View all projects", description: "Open every project, not only the ones they belong to." },
      { key: "projects:create", label: "Create projects", description: "Start new projects." },
      { key: "projects:manage_all", label: "Manage all projects", description: "Edit any project, its team and its board." },
      { key: "repositories:link", label: "Link repositories", description: "Link GitHub repositories to the projects they manage." },
    ],
  },
  {
    label: "Billing",
    permissions: [
      { key: "finance:read", label: "View billing", description: "See invoices, credit notes and recurring services." },
      { key: "finance:write", label: "Manage billing", description: "Create and issue invoices, record payments and manage services." },
    ],
  },
  {
    label: "Administration",
    permissions: [
      { key: "settings:manage", label: "Company settings", description: "Change company details, modules, billing settings and lookups. Receives renewal reminders." },
      { key: "github:manage", label: "GitHub", description: "Sync repositories and set access rules for the GitHub integration." },
      { key: "audit:read", label: "Account history", description: "See the history of changes made to accounts." },
      { key: "system:update", label: "System", description: "Configure email and the GitHub App, and install updates." },
    ],
  },
]

export interface RoleGrant {
  kind: RoleKind
  permissions: readonly Permission[]
}

export function hasPermission(role: RoleGrant, permission: Permission): boolean {
  return role.kind === "super_admin" || role.permissions.includes(permission)
}

/*
 * People who manage accounts may only hand out roles that grant nothing beyond
 * their own permissions, so nobody can raise someone else above themselves.
 * Super Admin and Client roles are assigned through their own flows.
 */
export function canAssignRole(actor: RoleGrant, target: RoleGrant): boolean {
  if (target.kind === "client") return false
  if (actor.kind === "super_admin") return true
  if (target.kind === "super_admin") return false
  return target.permissions.every((permission) => actor.permissions.includes(permission))
}

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value)
}
