"use client"

import { Trash2Icon } from "lucide-react"
import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import { DatePicker } from "@/components/forms/date-picker"
import { FormAlert } from "@/components/forms/form-alert"
import { FormField } from "@/components/forms/form-field"
import { SubmitButton } from "@/components/forms/submit-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useServerAction } from "@/hooks/use-server-action"
import { formatDate } from "@/lib/format"
import { addHoliday, removeHoliday } from "@/server/modules/leave/actions"
import type { HolidayRow } from "@/server/modules/leave/queries"

function AddHolidayForm() {
  const [state, submit] = useActionState(addHoliday, null)
  const errors = state && !state.ok ? state.fieldErrors : undefined

  useEffect(() => {
    if (state?.ok) toast.success("Holiday added")
  }, [state])

  return (
    <form key={state?.ok ? state.data.id : "new"} action={submit} className="flex flex-col gap-3">
      <FormAlert state={state} />
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
        <FormField id="holiday-date" label="Date" required errors={errors?.date}>
          <DatePicker id="holiday-date" name="date" required />
        </FormField>
        <FormField id="holiday-name" label="Name" required errors={errors?.name}>
          <Input id="holiday-name" name="name" required maxLength={80} autoComplete="off" placeholder="e.g. Dashain" />
        </FormField>
        <SubmitButton pendingLabel="Adding…">Add holiday</SubmitButton>
      </div>
    </form>
  )
}

function RemoveHoliday({ holiday }: { holiday: HolidayRow }) {
  const { isPending, run } = useServerAction()
  return (
    <Button
      variant="ghost"
      size="icon"
      className="text-destructive"
      aria-label={`Remove ${holiday.name}`}
      disabled={isPending}
      onClick={() => run(() => removeHoliday({ holidayId: holiday.id }), `${holiday.name} removed`)}
    >
      <Trash2Icon aria-hidden />
    </Button>
  )
}

export function HolidaysList({ holidays, year }: { holidays: HolidayRow[]; year: number }) {
  return (
    <div className="flex flex-col gap-4">
      <AddHolidayForm />
      {holidays.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No holidays added for {year}.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {holidays.map((holiday) => (
            <li key={holiday.id} className="flex items-center justify-between gap-3 p-2 pl-3 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{holiday.name}</span>
                <span className="text-muted-foreground"> · {formatDate(holiday.date)}</span>
              </span>
              <RemoveHoliday holiday={holiday} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
