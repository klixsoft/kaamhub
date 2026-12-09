import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { ButtonLink } from "@/components/layout/button-link"
import { monthLabel, shiftMonth } from "@/lib/months"

function hrefFor(base: string, month: string): string {
  return `${base}${base.includes("?") ? "&" : "?"}month=${month}`
}

export function MonthNav({ base, month, latest }: { base: string; month: string; latest?: string }) {
  const previous = shiftMonth(month, -1)
  const next = shiftMonth(month, 1)
  return (
    <nav aria-label="Month" className="flex flex-wrap gap-2">
      <ButtonLink href={hrefFor(base, previous)} variant="outline">
        <ChevronLeftIcon aria-hidden />
        {monthLabel(previous)}
      </ButtonLink>
      {!latest || month < latest ? (
        <ButtonLink href={hrefFor(base, next)} variant="outline">
          {monthLabel(next)}
          <ChevronRightIcon aria-hidden />
        </ButtonLink>
      ) : null}
    </nav>
  )
}
