import { pgEnum } from "drizzle-orm/pg-core"
import {
  BILLING_CYCLES,
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  SERVICE_STATUSES,
  TAX_KINDS,
} from "@/config/finance"
import { LEAVE_DAY_PARTS, LEAVE_STATUSES } from "@/config/leave"
import { PROJECT_ROLES, ROLE_KINDS } from "@/config/roles"
import {
  CLIENT_STATUSES,
  ENGAGEMENT_TYPES,
  ENVIRONMENT_HEALTH,
  ENVIRONMENT_KINDS,
  GITHUB_ACCESS_STATUSES,
  GITHUB_LINK_KINDS,
  GITHUB_PERMISSIONS,
  PULL_REQUEST_STATES,
  PRIORITIES,
  PROJECT_STATUSES,
  REPOSITORY_LABELS,
  TASK_TYPES,
  TASK_VISIBILITIES,
  USER_STATUSES,
} from "@/config/domain"

export const roleKindEnum = pgEnum("role_kind", ROLE_KINDS)
export const userStatusEnum = pgEnum("user_status", USER_STATUSES)
export const engagementTypeEnum = pgEnum("engagement_type", ENGAGEMENT_TYPES)
export const clientStatusEnum = pgEnum("client_status", CLIENT_STATUSES)
export const projectStatusEnum = pgEnum("project_status", PROJECT_STATUSES)
export const projectRoleEnum = pgEnum("project_role", PROJECT_ROLES)
export const priorityEnum = pgEnum("priority", PRIORITIES)
export const taskTypeEnum = pgEnum("task_type", TASK_TYPES)
export const taskVisibilityEnum = pgEnum("task_visibility", TASK_VISIBILITIES)
export const repositoryLabelEnum = pgEnum("repository_label", REPOSITORY_LABELS)
export const githubPermissionEnum = pgEnum("github_permission", GITHUB_PERMISSIONS)
export const githubAccessStatusEnum = pgEnum("github_access_status", GITHUB_ACCESS_STATUSES)
export const githubLinkKindEnum = pgEnum("github_link_kind", GITHUB_LINK_KINDS)
export const pullRequestStateEnum = pgEnum("pull_request_state", PULL_REQUEST_STATES)

export const taxKindEnum = pgEnum("tax_kind", TAX_KINDS)
export const invoiceStatusEnum = pgEnum("invoice_status", INVOICE_STATUSES)
export const paymentMethodEnum = pgEnum("payment_method", PAYMENT_METHODS)
export const billingCycleEnum = pgEnum("billing_cycle", BILLING_CYCLES)
export const serviceStatusEnum = pgEnum("service_status", SERVICE_STATUSES)
export const environmentKindEnum = pgEnum("environment_kind", ENVIRONMENT_KINDS)
export const environmentHealthEnum = pgEnum("environment_health", ENVIRONMENT_HEALTH)
export const leaveStatusEnum = pgEnum("leave_status", LEAVE_STATUSES)
export const leaveDayPartEnum = pgEnum("leave_day_part", LEAVE_DAY_PARTS)
