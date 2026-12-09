import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { SectionHeading } from "@/components/layout/section-heading"
import { IssueLetterDialog } from "@/components/letters/issue-letter-dialog"
import { RecipientLetters } from "@/components/letters/recipient-letters"
import { Skeleton } from "@/components/ui/skeleton"
import { todayIso } from "@/lib/dates"
import { lettersForRecipient, listTemplates } from "@/server/modules/letters/queries"
import { loadMemberContext } from "@/server/modules/people/context"

export const metadata: Metadata = { title: "Letters" }

async function MemberLetters({ params }: { params: PageProps<"/people/[userId]/letters">["params"] }) {
  const { userId } = await params
  const { member, canViewLetters } = await loadMemberContext(userId)
  if (!canViewLetters) notFound()
  const [letters, templates] = await Promise.all([lettersForRecipient(member.id, { includeRevoked: true }), listTemplates()])
  return (
    <>
      <SectionHeading
        title="Letters"
        description={`Letters issued to ${member.name}. They can download issued letters from their profile.`}
        actions={<IssueLetterDialog templates={templates} recipient={{ value: member.id, label: member.name }} today={todayIso()} />}
      />
      <RecipientLetters letters={letters} canManage emptyText="No letters issued yet." />
    </>
  )
}

export default function MemberLettersPage({ params }: PageProps<"/people/[userId]/letters">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <MemberLetters params={params} />
    </Suspense>
  )
}
