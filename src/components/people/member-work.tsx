import Link from "next/link"
import { PriorityBadge, ProjectStatusBadge } from "@/components/projects/badges"
import { Badge } from "@/components/ui/badge"
import { PROJECT_ROLE_LABELS } from "@/config/roles"
import { formatDate } from "@/lib/format"
import type { MemberWork } from "@/server/modules/people/record"

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{children}</p>
}

export function MemberWorkLists({ work }: { work: MemberWork }) {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="member-projects" className="flex flex-col gap-3">
        <h3 id="member-projects" className="font-semibold">
          Projects <span className="font-normal text-muted-foreground">{work.memberships.length}</span>
        </h3>
        {work.memberships.length === 0 ? (
          <EmptyNote>Not a member of any project you can see.</EmptyNote>
        ) : (
          <ul className="divide-y rounded-lg border">
            {work.memberships.map((project) => (
              <li key={project.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span className="min-w-0">
                  <Link href={`/projects/${project.id}`} className="font-medium hover:underline">
                    {project.name}
                  </Link>
                  <span className="text-muted-foreground">
                    {" "}
                    · <span className="font-mono text-xs">{project.code}</span> · {PROJECT_ROLE_LABELS[project.role]} since {formatDate(project.joinedAt)}
                  </span>
                </span>
                <ProjectStatusBadge status={project.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="member-cards" className="flex flex-col gap-3">
        <h3 id="member-cards" className="font-semibold">
          Open cards <span className="font-normal text-muted-foreground">{work.cards.length}</span>
        </h3>
        {work.cards.length === 0 ? (
          <EmptyNote>No open cards assigned.</EmptyNote>
        ) : (
          <ul className="divide-y rounded-lg border">
            {work.cards.map((card) => (
              <li key={card.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span className="min-w-0">
                  <Link href={`/projects/${card.projectId}/board?task=${card.number}`} className="font-medium hover:underline">
                    {card.title}
                  </Link>
                  <span className="text-muted-foreground">
                    {" "}
                    · <span className="font-mono text-xs">
                      {card.projectCode}-{card.number}
                    </span>{" "}
                    · {card.columnName}
                    {card.dueDate ? ` · due ${formatDate(card.dueDate)}` : ""}
                  </span>
                </span>
                <span className="flex gap-1.5">
                  <PriorityBadge priority={card.priority} />
                  {card.dueDate && card.dueDate < new Date().toISOString().slice(0, 10) ? <Badge variant="destructive">Overdue</Badge> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
