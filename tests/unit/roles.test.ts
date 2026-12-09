import { describe, expect, it } from "vitest"
import { canAssignRole, hasPermission, PERMISSION_GROUPS, PERMISSIONS, type RoleGrant } from "@/config/roles"

const superAdmin: RoleGrant = { kind: "super_admin", permissions: [] }
const hr: RoleGrant = { kind: "member", permissions: ["dashboard:view", "people:read", "people:write"] }
const employee: RoleGrant = { kind: "member", permissions: ["dashboard:view"] }
const admin: RoleGrant = { kind: "member", permissions: ["dashboard:view", "people:read", "people:write", "finance:read"] }
const client: RoleGrant = { kind: "client", permissions: [] }

describe("hasPermission", () => {
  it("gives Super Admins every permission and others only what their role lists", () => {
    expect(hasPermission(superAdmin, "system:update")).toBe(true)
    expect(hasPermission(hr, "people:write")).toBe(true)
    expect(hasPermission(hr, "finance:read")).toBe(false)
    expect(hasPermission(client, "dashboard:view")).toBe(false)
  })
})

describe("canAssignRole", () => {
  it("lets people hand out only roles within their own permissions", () => {
    expect(canAssignRole(hr, employee)).toBe(true)
    expect(canAssignRole(hr, admin)).toBe(false)
    expect(canAssignRole(hr, superAdmin)).toBe(false)
  })

  it("lets Super Admins assign any staff role but never the client role", () => {
    expect(canAssignRole(superAdmin, superAdmin)).toBe(true)
    expect(canAssignRole(superAdmin, admin)).toBe(true)
    expect(canAssignRole(superAdmin, client)).toBe(false)
  })
})

describe("permission groups", () => {
  it("describe every permission exactly once", () => {
    const listed = PERMISSION_GROUPS.flatMap((group) => group.permissions.map((permission) => permission.key))
    expect([...listed].sort()).toEqual([...PERMISSIONS].sort())
  })
})
