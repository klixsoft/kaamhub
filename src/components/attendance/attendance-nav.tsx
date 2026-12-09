import { UserIcon, UsersIcon } from "lucide-react"
import { ButtonLink } from "@/components/layout/button-link"

const LINKS = [
  { href: "/attendance", label: "My attendance", icon: UserIcon },
  { href: "/attendance/team", label: "Team", icon: UsersIcon },
] as const

export function AttendanceNav({ current }: { current: (typeof LINKS)[number]["href"] }) {
  return (
    <nav aria-label="Attendance" className="flex flex-wrap gap-1">
      {LINKS.map((link) => (
        <ButtonLink key={link.href} href={link.href} variant={link.href === current ? "secondary" : "ghost"} size="sm" aria-current={link.href === current ? "page" : undefined}>
          <link.icon aria-hidden />
          {link.label}
        </ButtonLink>
      ))}
    </nav>
  )
}
