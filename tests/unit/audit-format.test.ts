import { describe, expect, it } from "vitest"
import { describeAuditAction } from "@/lib/audit-format"

describe("describeAuditAction", () => {
  it("turns action codes into sentences", () => {
    expect(describeAuditAction("member.invitation_sent")).toBe("Member invitation sent")
    expect(describeAuditAction("")).toBe("")
  })
})
