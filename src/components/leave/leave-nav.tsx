import { CalendarDaysIcon, InboxIcon, SettingsIcon, UserIcon } from "lucide-react"
import { ButtonLink } from "@/components/layout/button-link"
import { Badge } from "@/components/ui/badge"

const LINKS = [
  { href: "/leave", label: "My leave", icon: UserIcon },
  { href: "/leave/approvals", label: "Approvals", icon: InboxIcon },
  { href: "/leave/calendar", label: "Team calendar", icon: CalendarDaysIcon },
  { href: "/leave/settings", label: "Settings", icon: SettingsIcon },
] as const

export type LeaveSection = (typeof LINKS)[number]["href"]

interface LeaveNavProps {
  current: LeaveSection
  canApprove: boolean
  canManage: boolean
  pendingCount: number
}

export function LeaveNav({ current, canApprove, canManage, pendingCount }: LeaveNavProps) {
  const visible = LINKS.filter((link) => (link.href !== "/leave/approvals" || canApprove) && (link.href !== "/leave/settings" || canManage))
  return (
    <nav aria-label="Leave" className="flex flex-wrap gap-1">
      {visible.map((link) => (
        <ButtonLink key={link.href} href={link.href} variant={link.href === current ? "secondary" : "ghost"} size="sm" aria-current={link.href === current ? "page" : undefined}>
          <link.icon aria-hidden />
          {link.label}
          {link.href === "/leave/approvals" && pendingCount > 0 ? (
            <Badge>
              {pendingCount}
              <span className="sr-only"> waiting</span>
            </Badge>
          ) : null}
        </ButtonLink>
      ))}
    </nav>
  )
}
