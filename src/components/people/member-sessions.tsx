"use client"

import { LaptopIcon, SmartphoneIcon } from "lucide-react"
import { ConfirmDialog } from "@/components/forms/confirm-dialog"
import { Button } from "@/components/ui/button"
import { useServerAction } from "@/hooks/use-server-action"
import { formatDateTime } from "@/lib/format"
import { describeDevice } from "@/lib/user-agent"
import type { ActiveSession } from "@/server/auth/session-store"
import { endMemberSessions } from "@/server/modules/people/actions"

interface MemberSessionsProps {
  userId: string
  name: string
  sessions: ActiveSession[]
  canSignOut: boolean
}

export function MemberSessions({ userId, name, sessions, canSignOut }: MemberSessionsProps) {
  const { isPending, run } = useServerAction()

  if (sessions.length === 0) {
    return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Not signed in on any device.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y rounded-lg border">
        {sessions.map((session) => {
          const device = describeDevice(session.userAgent)
          const Icon = device.mobile ? SmartphoneIcon : LaptopIcon
          return (
            <li key={session.id} className="flex items-start gap-3 p-3 text-sm">
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0">
                <span className="block font-medium">{device.label}</span>
                <span className="text-xs text-muted-foreground">
                  {session.ipAddress ?? "Unknown address"} · Last active {formatDateTime(session.lastUsedAt)} · Signed in {formatDateTime(session.createdAt)}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      {canSignOut ? (
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="self-start" disabled={isPending}>
              Sign out everywhere
            </Button>
          }
          title={`Sign ${name} out everywhere?`}
          description="Every device is signed out at once. They can sign in again with their password."
          confirmLabel="Sign out"
          destructive
          onConfirm={() => run(() => endMemberSessions({ userId }), `${name} has been signed out everywhere`)}
        />
      ) : null}
    </div>
  )
}
