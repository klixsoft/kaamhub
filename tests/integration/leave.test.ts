import { randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { db } from "@/server/db"
import { leaveRequests, leaveTypes, memberProfiles, roles, users } from "@/server/db/schema"
import { carryForwardLeave } from "@/server/modules/leave/carry-forward"
import { leaveBalances } from "@/server/modules/leave/queries"
import { approverIdsFor } from "@/server/modules/leave/service"

const year = 2031
const createdUsers: string[] = []
let leaveTypeId: string

async function createUser(roleName: string, name = "Leave Tester") {
  const [role] = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, roleName)).limit(1)
  const id = randomUUID()
  await db.insert(users).values({ id, name, email: `${id}@test.invalid`, roleId: role.id, status: "active", createdAt: new Date("2029-06-01T00:00:00Z") })
  createdUsers.push(id)
  return id
}

beforeAll(async () => {
  const [type] = await db
    .insert(leaveTypes)
    .values({ name: `Annual ${randomUUID()}`, annualDays: 12, carryForwardDays: 5, createdAt: new Date("2029-01-01T00:00:00Z") })
    .returning({ id: leaveTypes.id })
  leaveTypeId = type.id
})

afterAll(async () => {
  await db.delete(users).where(inArray(users.id, createdUsers))
  await db.delete(leaveTypes).where(eq(leaveTypes.id, leaveTypeId))
})

describe("carry forward", () => {
  it("moves unused days into the new year up to the limit, once", async () => {
    const light = await createUser("Employee")
    const heavy = await createUser("Employee")
    await db.insert(leaveRequests).values([
      { userId: light, leaveTypeId, startDate: "2030-03-02", endDate: "2030-03-03", days: 2, status: "approved" },
      { userId: heavy, leaveTypeId, startDate: "2030-04-01", endDate: "2030-04-10", days: 9, status: "approved" },
      { userId: heavy, leaveTypeId, startDate: "2030-05-01", endDate: "2030-05-01", days: 1, status: "rejected" },
    ])

    expect(await carryForwardLeave(year)).toBeGreaterThanOrEqual(2)
    expect(await carryForwardLeave(year)).toBe(0)

    const [lightBalance] = await leaveBalances(light, year, leaveTypeId)
    const [heavyBalance] = await leaveBalances(heavy, year, leaveTypeId)
    expect(lightBalance?.available).toBe(17)
    expect(heavyBalance?.available).toBe(15)
  })

  it("counts pending requests against what is left", async () => {
    const person = await createUser("Employee")
    await db.insert(leaveRequests).values({ userId: person, leaveTypeId, startDate: `${year}-02-02`, endDate: `${year}-02-04`, days: 3, status: "pending" })
    const [balance] = await leaveBalances(person, year, leaveTypeId)
    expect(balance).toMatchObject({ taken: 0, pending: 3 })
  })
})

describe("approvers", () => {
  it("asks the reporting manager first", async () => {
    const manager = await createUser("Employee", "Manager")
    const report = await createUser("Employee", "Report")
    await db.insert(memberProfiles).values({ userId: report, managerId: manager })
    expect(await approverIdsFor(report)).toEqual([manager])
  })

  it("falls back to people who manage leave when there is no manager", async () => {
    const hr = await createUser("HR", "HR person")
    const loner = await createUser("Employee", "No manager")
    const approvers = await approverIdsFor(loner)
    expect(approvers).toContain(hr)
    expect(approvers).not.toContain(loner)
  })
})
