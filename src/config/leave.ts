export const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const

/*
 * Sunday to Friday is the common work week in Nepal, where most teams using
 * Nexus started. Each company sets its own week in Settings → Leave.
 */
export const DEFAULT_WORK_DAYS = [0, 1, 2, 3, 4, 5] as const

export const LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const
export type LeaveStatus = (typeof LEAVE_STATUSES)[number]

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: "Waiting for approval",
  approved: "Approved",
  rejected: "Declined",
  cancelled: "Cancelled",
}

export const LEAVE_DAY_PARTS = ["full", "first_half", "second_half"] as const
export type LeaveDayPart = (typeof LEAVE_DAY_PARTS)[number]

export const LEAVE_DAY_PART_LABELS: Record<LeaveDayPart, string> = {
  full: "Full days",
  first_half: "First half of the day",
  second_half: "Second half of the day",
}
