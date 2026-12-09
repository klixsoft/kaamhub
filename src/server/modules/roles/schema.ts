import { z } from "zod"
import { EDITABLE_ROLE_KINDS, PERMISSIONS } from "@/config/roles"

export const roleSchema = z.object({
  name: z.string().trim().min(2, "Enter a role name").max(60, "Use 60 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(240, "Use 240 characters or fewer")
    .transform((value) => value || null)
    .nullish(),
  kind: z.enum(EDITABLE_ROLE_KINDS),
  permissions: z.array(z.enum(PERMISSIONS)).default([]),
})

export type RoleInput = z.infer<typeof roleSchema>

export const roleIdSchema = z.object({ roleId: z.uuid() })
