import { z } from "zod"
import { LEAVE_DAY_PARTS } from "@/config/leave"

const halfDays = (label: string) =>
  z.coerce
    .number(`Enter the ${label}`)
    .min(0, "Use 0 or more")
    .max(366, "Use 366 or fewer")
    .refine((value) => Number.isInteger(value * 2), "Use whole or half days, e.g. 12 or 1.5")

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null)

export const leaveTypeSchema = z.object({
  leaveTypeId: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a name").max(60),
  annualDays: z.preprocess((value) => (typeof value === "string" && value.trim() !== "" ? value : null), halfDays("yearly allowance").nullable()),
  carryForwardDays: halfDays("carry-forward limit").default(0),
  isPaid: z.stringbool().default(false),
  isActive: z.stringbool().default(false),
})

export const leaveTypeIdSchema = z.object({ leaveTypeId: z.uuid() })

export const holidaySchema = z.object({
  date: z.iso.date("Choose the date"),
  name: z.string().trim().min(2, "Enter a name").max(80),
})

export const holidayIdSchema = z.object({ holidayId: z.uuid() })

export const workWeekSchema = z.object({
  workDays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Choose at least one working day"),
})

export const leaveRequestSchema = z
  .object({
    leaveTypeId: z.uuid("Choose a leave type"),
    startDate: z.iso.date("Choose the first day"),
    endDate: z.iso.date("Choose the last day"),
    dayPart: z.enum(LEAVE_DAY_PARTS).default("full"),
    reason: optionalText(500),
  })
  .superRefine((value, context) => {
    if (value.endDate < value.startDate) context.addIssue({ code: "custom", path: ["endDate"], message: "The last day must be on or after the first day" })
    if (value.dayPart !== "full" && value.endDate !== value.startDate) {
      context.addIssue({ code: "custom", path: ["dayPart"], message: "Half days are for a single day. Make the first and last day the same." })
    }
    if (value.startDate.slice(0, 4) !== value.endDate.slice(0, 4)) {
      context.addIssue({ code: "custom", path: ["endDate"], message: "Leave is counted per calendar year. Make one request up to 31 December and another from 1 January." })
    }
  })

export const leaveRequestIdSchema = z.object({ requestId: z.uuid() })

export const leaveDecisionSchema = z.object({
  requestId: z.uuid(),
  decision: z.enum(["approved", "rejected"]),
  note: optionalText(500),
})

export const leaveAdjustmentSchema = z.object({
  userId: z.string().min(1),
  leaveTypeId: z.uuid("Choose a leave type"),
  year: z.coerce.number().int().min(2000).max(2100),
  days: z.coerce
    .number("Enter the number of days")
    .min(-366)
    .max(366)
    .refine((value) => value !== 0, "Enter a number other than 0")
    .refine((value) => Number.isInteger(value * 2), "Use whole or half days, e.g. 2 or -1.5"),
  reason: z.string().trim().min(3, "Say why the balance is changing").max(240),
})
