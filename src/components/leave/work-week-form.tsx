"use client"

import { useActionState, useEffect, useState } from "react"
import { toast } from "sonner"
import { FormAlert } from "@/components/forms/form-alert"
import { SubmitButton } from "@/components/forms/submit-button"
import { Checkbox } from "@/components/ui/checkbox"
import { WEEKDAY_LABELS } from "@/config/leave"
import { saveWorkWeek } from "@/server/modules/leave/actions"

export function WorkWeekForm({ workDays }: { workDays: readonly number[] }) {
  const [state, submit] = useActionState(saveWorkWeek, null)
  const [selected, setSelected] = useState(new Set(workDays))

  useEffect(() => {
    if (state?.ok) toast.success("Work week saved")
  }, [state])

  function toggle(day: number, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(day)
      else next.delete(day)
      return next
    })
  }

  return (
    <form action={submit} className="flex flex-col gap-4">
      <FormAlert state={state} />
      <fieldset>
        <legend className="sr-only">Working days</legend>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKDAY_LABELS.map((label, day) => (
            <li key={label}>
              <label htmlFor={`work-day-${day}`} className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm">
                <Checkbox id={`work-day-${day}`} checked={selected.has(day)} onCheckedChange={(checked) => toggle(day, checked === true)} />
                {label}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      {[...selected].map((day) => (
        <input key={day} type="hidden" name="workDays[]" value={day} />
      ))}
      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving…" disabled={selected.size === 0}>
          Save work week
        </SubmitButton>
      </div>
    </form>
  )
}
