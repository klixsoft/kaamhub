"use client"

import { SlidersHorizontalIcon } from "lucide-react"
import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import { FormAlert } from "@/components/forms/form-alert"
import { FormDialog } from "@/components/forms/form-dialog"
import { FormField } from "@/components/forms/form-field"
import { OptionCombobox } from "@/components/forms/option-combobox"
import { SubmitButton } from "@/components/forms/submit-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Option } from "@/lib/options"
import { adjustLeaveBalance } from "@/server/modules/leave/actions"

interface AdjustBalanceProps {
  userId: string
  name: string
  year: number
  types: Option[]
}

function AdjustBalanceForm({ userId, year, types, onSaved }: AdjustBalanceProps & { onSaved: () => void }) {
  const [state, submit] = useActionState(adjustLeaveBalance, null)
  const errors = state && !state.ok ? state.fieldErrors : undefined

  useEffect(() => {
    if (!state?.ok) return
    toast.success("Balance adjusted")
    onSaved()
  }, [state, onSaved])

  return (
    <form action={submit} className="flex flex-col gap-5">
      <FormAlert state={state} />
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="year" value={year} />
      <FormField id="adjust-type" label="Leave type" required errors={errors?.leaveTypeId}>
        <OptionCombobox id="adjust-type" name="leaveTypeId" required options={types} defaultValue={types[0] ?? null} />
      </FormField>
      <FormField id="adjust-days" label="Days" required errors={errors?.days} description="Use a negative number to take days away, e.g. -1.5.">
        <Input id="adjust-days" name="days" type="number" inputMode="decimal" step={0.5} min={-366} max={366} required />
      </FormField>
      <FormField id="adjust-reason" label="Reason" required errors={errors?.reason} description="Kept in the account history.">
        <Input id="adjust-reason" name="reason" required minLength={3} maxLength={240} autoComplete="off" placeholder="e.g. Worked on a public holiday" />
      </FormField>
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving…">Adjust balance</SubmitButton>
      </div>
    </form>
  )
}

export function AdjustBalanceButton(props: AdjustBalanceProps) {
  return (
    <FormDialog
      title={`Adjust ${props.name}'s ${props.year} balance`}
      description="Adds or removes days on top of the yearly allowance."
      className="sm:max-w-lg"
      trigger={
        <Button variant="outline">
          <SlidersHorizontalIcon aria-hidden />
          Adjust balance
        </Button>
      }
    >
      {(close) => <AdjustBalanceForm {...props} onSaved={close} />}
    </FormDialog>
  )
}
