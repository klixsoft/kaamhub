import type { Metadata } from "next"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { MemberWorkLists } from "@/components/people/member-work"
import { Skeleton } from "@/components/ui/skeleton"
import { loadMemberContext } from "@/server/modules/people/context"
import { memberWork } from "@/server/modules/people/record"

export const metadata: Metadata = { title: "Projects and cards" }

async function MemberWork({ params }: { params: PageProps<"/people/[userId]/work">["params"] }) {
  const { userId } = await params
  const { user, member } = await loadMemberContext(userId)
  return <MemberWorkLists work={await memberWork(user, member.id)} />
}

export default function MemberWorkPage({ params }: PageProps<"/people/[userId]/work">) {
  return (
    <>
      <SectionHeading title="Projects and cards" description="Projects this person belongs to and the cards assigned to them that are not done yet." />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <MemberWork params={params} />
      </Suspense>
    </>
  )
}
