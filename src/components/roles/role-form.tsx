"use client"

import { useActionState, useEffect, useState } from "react"
import { toast } from "sonner"
import { FormAlert } from "@/components/forms/form-alert"
import { FormField } from "@/components/forms/form-field"
import { OptionCombobox } from "@/components/forms/option-combobox"
import { SubmitButton } from "@/components/forms/submit-button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { EDITABLE_ROLE_KINDS, type EditableRoleKind, PERMISSION_GROUPS, type Permission, ROLE_KIND_LABELS } from "@/config/roles"
import type { Option } from "@/lib/options"
import { createRole, updateRole } from "@/server/modules/roles/actions"

export interface RoleFormDefaults {
  roleId: string
  name: string
  description: string | null
  kind: EditableRoleKind
  permissions: Permission[]
}

const KIND_DESCRIPTIONS: Record<EditableRoleKind, string> = {
  member: "Part of the team, with no end date on their access.",
  freelancer: "Works on projects for a limited time. An access expiry date can be set on each person.",
}

const kindOptions: Option[] = EDITABLE_ROLE_KINDS.map((kind) => ({ value: kind, label: ROLE_KIND_LABELS[kind], description: KIND_DESCRIPTIONS[kind] }))

export function RoleForm({ defaults, onSaved }: { defaults?: RoleFormDefaults; onSaved: () => void }) {
  const [state, submit] = useActionState(defaults ? updateRole : createRole, null)
  const [granted, setGranted] = useState<Set<Permission>>(new Set(defaults?.permissions ?? ["dashboard:view"]))
  const errors = state && !state.ok ? state.fieldErrors : undefined

  useEffect(() => {
    if (!state?.ok) return
    toast.success(defaults ? "Role updated" : "Role created")
    onSaved()
  }, [state, defaults, onSaved])

  function toggle(permission: Permission, checked: boolean) {
    setGranted((current) => {
      const next = new Set(current)
      if (checked) next.add(permission)
      else next.delete(permission)
      return next
    })
  }

  return (
    <form action={submit} className="flex flex-col gap-5">
      {defaults ? <input type="hidden" name="roleId" value={defaults.roleId} /> : null}
      {[...granted].map((permission) => (
        <input key={permission} type="hidden" name="permissions[]" value={permission} />
      ))}
      <FormAlert state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="role-name" label="Name" required errors={errors?.name}>
          <Input id="role-name" name="name" defaultValue={defaults?.name} required maxLength={60} autoComplete="off" aria-invalid={Boolean(errors?.name) || undefined} />
        </FormField>
        <FormField id="role-kind" label="Type" required errors={errors?.kind}>
          <OptionCombobox
            id="role-kind"
            name="kind"
            required
            options={kindOptions}
            defaultValue={kindOptions.find((option) => option.value === (defaults?.kind ?? "member")) ?? null}
          />
        </FormField>
        <FormField id="role-description" label="Description" errors={errors?.description} className="sm:col-span-2">
          <Textarea id="role-description" name="description" defaultValue={defaults?.description ?? ""} maxLength={240} rows={2} />
        </FormField>
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-medium">Permissions</legend>
        {errors?.permissions ? <p className="text-sm text-destructive">{errors.permissions[0]}</p> : null}
        {PERMISSION_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-2">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{group.label}</p>
            <ul className="divide-y rounded-lg border">
              {group.permissions.map((permission) => {
                const id = `permission-${permission.key.replace(":", "-")}`
                return (
                  <li key={permission.key}>
                    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 p-3">
                      <Checkbox id={id} className="mt-0.5" checked={granted.has(permission.key)} onCheckedChange={(checked) => toggle(permission.key, checked === true)} />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-medium">{permission.label}</span>
                        <span className="block text-sm text-muted-foreground">{permission.description}</span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </fieldset>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving…">{defaults ? "Save role" : "Create role"}</SubmitButton>
      </div>
    </form>
  )
}
