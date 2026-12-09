"use client"

import { useActionState, useEffect, useState } from "react"
import { toast } from "sonner"
import { DatePicker } from "@/components/forms/date-picker"
import { FormAlert } from "@/components/forms/form-alert"
import { FormField } from "@/components/forms/form-field"
import { OptionCombobox } from "@/components/forms/option-combobox"
import { SubmitButton } from "@/components/forms/submit-button"
import { Textarea } from "@/components/ui/textarea"
import { LEAVE_DAY_PART_LABELS, LEAVE_DAY_PARTS } from "@/config/leave"
import { formatDays } from "@/lib/leave-days"
import type { Option } from "@/lib/options"
import { requestLeave } from "@/server/modules/leave/actions"
import type { LeaveBalance } from "@/server/modules/leave/queries"

const dayPartOptions: Option[] = LEAVE_DAY_PARTS.map((part) => ({ value: part, label: LEAVE_DAY_PART_LABELS[part] }))

function typeOption(balance: LeaveBalance): Option {
  return {
    value: balance.leaveTypeId,
    label: balance.name,
    description: balance.available === null ? "No limit" : `${formatDays(Math.max(balance.available, 0))} left`,
  }
}

export function LeaveRequestForm({ balances, today, onSaved }: { balances: LeaveBalance[]; today: string; onSaved: () => void }) {
  const [state, submit] = useActionState(requestLeave, null)
  const [startDate, setStartDate] = useState<string | null>(today)
  const [endDate, setEndDate] = useState<string | null>(today)
  const errors = state && !state.ok ? state.fieldErrors : undefined
  const singleDay = Boolean(startDate) && startDate === endDate
  const typeOptions = balances.map(typeOption)

  useEffect(() => {
    if (!state?.ok) return
    toast.success("Leave requested. You will be notified when it is decided.")
    onSaved()
  }, [state, onSaved])

  function changeStart(value: string | null) {
    setStartDate(value)
    if (value && (!endDate || endDate < value)) setEndDate(value)
  }

  return (
    <form action={submit} className="flex flex-col gap-5">
      <FormAlert state={state} />
      <FormField id="leaveTypeId" label="Leave type" required errors={errors?.leaveTypeId}>
        <OptionCombobox id="leaveTypeId" name="leaveTypeId" required options={typeOptions} defaultValue={typeOptions[0] ?? null} invalid={Boolean(errors?.leaveTypeId)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="startDate" label="First day" required errors={errors?.startDate}>
          <DatePicker id="startDate" name="startDate" required value={startDate} onChange={changeStart} invalid={Boolean(errors?.startDate)} />
        </FormField>
        <FormField id="endDate" label="Last day" required errors={errors?.endDate}>
          <DatePicker id="endDate" name="endDate" required value={endDate} onChange={setEndDate} invalid={Boolean(errors?.endDate)} />
        </FormField>
      </div>
      {singleDay ? (
        <FormField id="dayPart" label="How much of the day" required errors={errors?.dayPart}>
          <OptionCombobox id="dayPart" name="dayPart" required options={dayPartOptions} defaultValue={dayPartOptions[0]} invalid={Boolean(errors?.dayPart)} />
        </FormField>
      ) : (
        <input type="hidden" name="dayPart" value="full" />
      )}
      <FormField id="reason" label="Reason" errors={errors?.reason} description="Shared with whoever approves the request.">
        <Textarea id="reason" name="reason" maxLength={500} rows={3} />
      </FormField>
      <p className="text-sm text-muted-foreground">Weekends and company holidays inside these dates are not counted.</p>
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Sending…">Request leave</SubmitButton>
      </div>
    </form>
  )
}
