"use client"

import { CopyIcon, LockIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { ConfirmDialog } from "@/components/forms/confirm-dialog"
import { FormDialog } from "@/components/forms/form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { type EditableRoleKind, PERMISSIONS, ROLE_KIND_LABELS } from "@/config/roles"
import { useServerAction } from "@/hooks/use-server-action"
import { deleteRole, duplicateRole } from "@/server/modules/roles/actions"
import type { RoleRow } from "@/server/modules/roles/queries"
import { RoleForm } from "./role-form"

function accessSummary(role: RoleRow): string {
  if (role.kind === "super_admin") return "Every permission"
  if (role.kind === "client") return "Client portal only"
  return `${role.permissions.length} of ${PERMISSIONS.length} permissions`
}

function isEditableKind(kind: RoleRow["kind"]): kind is EditableRoleKind {
  return kind === "member" || kind === "freelancer"
}

export function NewRoleButton() {
  return (
    <FormDialog
      title="New role"
      description="Choose what people with this role can see and do."
      trigger={
        <Button>
          <PlusIcon aria-hidden />
          New role
        </Button>
      }
    >
      {(close) => <RoleForm onSaved={close} />}
    </FormDialog>
  )
}

function RoleActions({ role, kind }: { role: RoleRow; kind: EditableRoleKind }) {
  const { isPending, run } = useServerAction()
  return (
    <div className="flex shrink-0 gap-1">
      <FormDialog
        title={`Edit ${role.name}`}
        description="Changes apply to everyone with this role the next time they load a page."
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Edit ${role.name}`}>
            <PencilIcon aria-hidden />
          </Button>
        }
      >
        {(close) => (
          <RoleForm defaults={{ roleId: role.id, name: role.name, description: role.description, kind, permissions: role.permissions }} onSaved={close} />
        )}
      </FormDialog>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Duplicate ${role.name}`}
        disabled={isPending}
        onClick={() => run(() => duplicateRole({ roleId: role.id }), `Copy of ${role.name} created`)}
      >
        <CopyIcon aria-hidden />
      </Button>
      <ConfirmDialog
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive"
            aria-label={role.userCount > 0 ? `${role.name} cannot be deleted while people have it` : `Delete ${role.name}`}
            disabled={isPending || role.userCount > 0}
          >
            <Trash2Icon aria-hidden />
          </Button>
        }
        title={`Delete the ${role.name} role?`}
        description="The role is removed permanently. Nobody has it at the moment."
        confirmLabel="Delete"
        destructive
        onConfirm={() => run(() => deleteRole({ roleId: role.id }), `${role.name} deleted`)}
      />
    </div>
  )
}

export function RolesList({ roles }: { roles: RoleRow[] }) {
  return (
    <ul className="divide-y rounded-lg border">
      {roles.map((role) => (
        <li key={role.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {role.name}
              <Badge variant={role.kind === "freelancer" ? "outline" : "secondary"}>{ROLE_KIND_LABELS[role.kind]}</Badge>
              {role.isLocked ? (
                <Badge variant="outline">
                  <LockIcon aria-hidden />
                  Built in
                </Badge>
              ) : null}
            </p>
            {role.description ? <p className="text-sm text-muted-foreground">{role.description}</p> : null}
            <p className="text-xs text-muted-foreground">
              {accessSummary(role)} · {role.userCount} {role.userCount === 1 ? "person" : "people"}
            </p>
          </div>
          {isEditableKind(role.kind) && !role.isLocked ? <RoleActions role={role} kind={role.kind} /> : null}
        </li>
      ))}
    </ul>
  )
}
