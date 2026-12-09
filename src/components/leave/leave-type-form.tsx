"use client"

import { useActionState, useEffect, useState } from "react"
import { toast } from "sonner"
import { FormAlert } from "@/components/forms/form-alert"
import { FormField } from "@/components/forms/form-field"
import { SubmitButton } from "@/components/forms/submit-button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { saveLeaveType } from "@/server/modules/leave/actions"
import type { LeaveTypeRow } from "@/server/modules/leave/queries"

function SwitchField({ name, label, description, defaultChecked }: { name: string; label: string; description: string; defaultChecked: boolean }) {
  const [checked, setChecked] = useState(defaultChecked)
  return (
    <label htmlFor={`leave-type-${name}`} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
      <Switch id={`leave-type-${name}`} checked={checked} onCheckedChange={setChecked} />
      <input type="hidden" name={name} value={String(checked)} />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

export function LeaveTypeForm({ defaults, onSaved }: { defaults?: LeaveTypeRow; onSaved: () => void }) {
  const [state, submit] = useActionState(saveLeaveType, null)
  const errors = state && !state.ok ? state.fieldErrors : undefined

  useEffect(() => {
    if (!state?.ok) return
    toast.success(defaults ? "Leave type updated" : "Leave type added")
    onSaved()
  }, [state, defaults, onSaved])

  return (
    <form action={submit} className="flex flex-col gap-5">
      <FormAlert state={state} />
      {defaults ? <input type="hidden" name="leaveTypeId" value={defaults.id} /> : null}
      <FormField id="leave-type-name" label="Name" required errors={errors?.name}>
        <Input id="leave-type-name" name="name" defaultValue={defaults?.name} required maxLength={60} placeholder="e.g. Annual leave" autoComplete="off" />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="leave-type-annual" label="Days per year" errors={errors?.annualDays} description="Leave empty for no limit, e.g. unpaid leave.">
          <Input id="leave-type-annual" name="annualDays" type="number" inputMode="decimal" min={0} max={366} step={0.5} defaultValue={defaults?.annualDays ?? ""} />
        </FormField>
        <FormField id="leave-type-carry" label="Carry forward up to" required errors={errors?.carryForwardDays} description="Unused days moved into next year. 0 turns it off.">
          <Input id="leave-type-carry" name="carryForwardDays" type="number" inputMode="decimal" min={0} max={366} step={0.5} defaultValue={defaults?.carryForwardDays ?? 0} required />
        </FormField>
      </div>
      <SwitchField name="isPaid" label="Paid leave" description="Shown on balances so people know whether the days are paid." defaultChecked={defaults?.isPaid ?? true} />
      <SwitchField name="isActive" label="In use" description="Turn off to stop new requests. Existing requests and balances are kept." defaultChecked={defaults?.isActive ?? true} />
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving…">{defaults ? "Save leave type" : "Add leave type"}</SubmitButton>
      </div>
    </form>
  )
}
