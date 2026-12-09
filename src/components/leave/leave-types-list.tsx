"use client"

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { ConfirmDialog } from "@/components/forms/confirm-dialog"
import { FormDialog } from "@/components/forms/form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useServerAction } from "@/hooks/use-server-action"
import { formatDays } from "@/lib/leave-days"
import { deleteLeaveType } from "@/server/modules/leave/actions"
import type { LeaveTypeRow } from "@/server/modules/leave/queries"
import { LeaveTypeForm } from "./leave-type-form"

function summary(type: LeaveTypeRow): string {
  const allowance = type.annualDays === null ? "No limit" : `${formatDays(type.annualDays)} a year`
  const carry = type.carryForwardDays > 0 ? ` · up to ${formatDays(type.carryForwardDays)} carried forward` : ""
  return `${allowance}${carry} · ${type.isPaid ? "paid" : "unpaid"}`
}

export function NewLeaveTypeButton() {
  return (
    <FormDialog
      title="New leave type"
      className="sm:max-w-lg"
      trigger={
        <Button variant="outline">
          <PlusIcon aria-hidden />
          Add leave type
        </Button>
      }
    >
      {(close) => <LeaveTypeForm onSaved={close} />}
    </FormDialog>
  )
}

function LeaveTypeActions({ type }: { type: LeaveTypeRow }) {
  const { isPending, run } = useServerAction()
  return (
    <div className="flex shrink-0 gap-1">
      <FormDialog
        title={`Edit ${type.name}`}
        description="Changes apply to balances straight away."
        className="sm:max-w-lg"
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Edit ${type.name}`}>
            <PencilIcon aria-hidden />
          </Button>
        }
      >
        {(close) => <LeaveTypeForm defaults={type} onSaved={close} />}
      </FormDialog>
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="icon" className="text-destructive" aria-label={`Delete ${type.name}`} disabled={isPending}>
            <Trash2Icon aria-hidden />
          </Button>
        }
        title={`Delete ${type.name}?`}
        description="Only leave types that have never been requested can be deleted. Turn a used type off instead."
        confirmLabel="Delete"
        destructive
        onConfirm={() => run(() => deleteLeaveType({ leaveTypeId: type.id }), `${type.name} deleted`)}
      />
    </div>
  )
}

export function LeaveTypesList({ types }: { types: LeaveTypeRow[] }) {
  if (types.length === 0) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No leave types yet. Add the kinds of leave your company offers, such as annual, sick or unpaid leave.</p>
  }
  return (
    <ul className="divide-y rounded-lg border">
      {types.map((type) => (
        <li key={type.id} className="flex items-start justify-between gap-3 p-3">
          <div className="min-w-0 space-y-0.5 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {type.name}
              {type.isActive ? null : <Badge variant="outline">Turned off</Badge>}
            </p>
            <p className="text-muted-foreground">{summary(type)}</p>
          </div>
          <LeaveTypeActions type={type} />
        </li>
      ))}
    </ul>
  )
}
