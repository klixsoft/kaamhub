"use client"

import {
  BriefcaseIcon,
  CalendarDaysIcon,
  ClockIcon,
  FileSignatureIcon,
  FileTextIcon,
  GitBranchIcon,
  GlobeIcon,
  KanbanSquareIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  type LucideIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export const SECTION_NAV_ICONS = [
  "overview",
  "board",
  "requests",
  "documents",
  "time",
  "team",
  "environments",
  "repositories",
  "settings",
  "profile",
  "work",
  "letters",
  "leave",
  "access",
] as const
export type SectionNavIcon = (typeof SECTION_NAV_ICONS)[number]

const ICONS: Record<SectionNavIcon, LucideIcon> = {
  overview: LayoutDashboardIcon,
  board: KanbanSquareIcon,
  requests: LifeBuoyIcon,
  documents: FileTextIcon,
  time: ClockIcon,
  team: UsersIcon,
  environments: GlobeIcon,
  repositories: GitBranchIcon,
  settings: SettingsIcon,
  profile: UserIcon,
  work: BriefcaseIcon,
  letters: FileSignatureIcon,
  leave: CalendarDaysIcon,
  access: ShieldCheckIcon,
}

export interface SectionNavItem {
  href: string
  label: string
  icon: SectionNavIcon
  exact?: boolean
}

export function SectionNav({ label, items }: { label: string; items: SectionNavItem[] }) {
  const pathname = usePathname()
  return (
    <nav aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((item) => {
        const Icon = ICONS[item.icon]
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
