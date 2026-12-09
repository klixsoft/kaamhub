"use client"

import { PlusIcon } from "lucide-react"
import { FormDialog } from "@/components/forms/form-dialog"
import { Button } from "@/components/ui/button"
import type { LeaveBalance } from "@/server/modules/leave/queries"
import { LeaveRequestForm } from "./leave-request-form"

export function RequestLeaveButton({ balances, today }: { balances: LeaveBalance[]; today: string }) {
  return (
    <FormDialog
      title="Request leave"
      description="Your manager is notified. If you have no manager, the people who manage leave are."
      className="sm:max-w-lg"
      trigger={
        <Button>
          <PlusIcon aria-hidden />
          Request leave
        </Button>
      }
    >
      {(close) => <LeaveRequestForm balances={balances} today={today} onSaved={close} />}
    </FormDialog>
  )
}
