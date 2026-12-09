import type { ModuleKey, ModuleState } from "./modules"
import { hasPermission, type Permission, type RoleGrant } from "./roles"

export const NAV_ICONS = ["dashboard", "projects", "timesheets", "invoices", "services", "people", "letters", "clients", "settings", "billing", "email", "github", "system", "roles", "leave", "attendance"] as const
export type NavIcon = (typeof NAV_ICONS)[number]

export interface NavItem {
  title: string
  href: string
  icon: NavIcon
  permission?: Permission
  clientVisible?: boolean
  module?: ModuleKey
  superAdminOnly?: boolean
}

export interface NavSection {
  label: string
  items: NavItem[]
}

const NAVIGATION: NavSection[] = [
  {
    label: "Work",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: "dashboard", permission: "dashboard:view" },
      { title: "Projects", href: "/projects", icon: "projects" },
      { title: "Timesheets", href: "/timesheets", icon: "timesheets", permission: "dashboard:view" },
    ],
  },
  {
    label: "Team",
    items: [
      { title: "People", href: "/people", icon: "people", permission: "people:read" },
      { title: "Leave", href: "/leave", icon: "leave", permission: "dashboard:view", module: "leave" },
      { title: "Attendance", href: "/attendance", icon: "attendance", permission: "dashboard:view", module: "leave" },
      { title: "Letters", href: "/letters", icon: "letters", permission: "letters:manage" },
    ],
  },
  {
    label: "Clients and billing",
    items: [
      { title: "Clients", href: "/clients", icon: "clients", permission: "clients:read", module: "clients" },
      { title: "Invoices", href: "/invoices", icon: "invoices", permission: "finance:read", clientVisible: true, module: "invoices" },
      { title: "Services", href: "/services", icon: "services", permission: "finance:read", module: "services" },
    ],
  },
  {
    label: "Administration",
    items: [
      { title: "Settings", href: "/settings/general", icon: "settings", permission: "settings:manage" },
      { title: "Billing", href: "/settings/billing", icon: "billing", permission: "settings:manage", module: "invoices" },
      { title: "Roles", href: "/settings/roles", icon: "roles", superAdminOnly: true },
      { title: "Email", href: "/settings/email", icon: "email", permission: "system:update" },
      { title: "GitHub", href: "/settings/github", icon: "github", permission: "github:manage", module: "github" },
      { title: "System", href: "/settings/system", icon: "system", permission: "system:update" },
    ],
  },
]

export function navigationFor({ role }: { role: RoleGrant }, modules: ModuleState): NavSection[] {
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        (!item.module || modules[item.module]) &&
        (!item.superAdminOnly || role.kind === "super_admin") &&
        (!item.permission || hasPermission(role, item.permission) || (role.kind === "client" && item.clientVisible === true)),
    ),
  })).filter((section) => section.items.length > 0)
}

export function homePathFor({ role }: { role: RoleGrant }): string {
  return hasPermission(role, "dashboard:view") ? "/dashboard" : "/projects"
}
