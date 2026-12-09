import { randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"
import { db } from "@/server/db"
import { roles, users } from "@/server/db/schema"
import { assertAnotherSuperAdmin } from "@/server/modules/roles/service"

const createdUsers: string[] = []

async function createSuperAdmin(status: "active" | "inactive" = "active") {
  const [role] = await db.select({ id: roles.id }).from(roles).where(eq(roles.kind, "super_admin")).limit(1)
  const id = randomUUID()
  await db.insert(users).values({ id, name: "Owner", email: `${id}@test.invalid`, roleId: role.id, status })
  createdUsers.push(id)
  return id
}

afterAll(async () => {
  await db.delete(users).where(inArray(users.id, createdUsers))
})

describe("last Super Admin protection", () => {
  it("refuses to demote or deactivate the only active Super Admin", async () => {
    const owner = await createSuperAdmin()
    await createSuperAdmin("inactive")
    await expect(assertAnotherSuperAdmin(owner)).rejects.toThrow(/at least one active Super Admin/)
  })

  it("allows it once another active Super Admin exists", async () => {
    const [owner] = createdUsers
    await createSuperAdmin()
    await expect(assertAnotherSuperAdmin(owner)).resolves.toBeUndefined()
  })
})
