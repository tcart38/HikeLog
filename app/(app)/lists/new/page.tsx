import type { Metadata } from "next"

import { CustomListForm } from "@/components/custom-list-form"
import { PageHeader } from "@/components/page-header"
import { listLists } from "@/lib/progress"
import { peakOptions, requireUser } from "@/lib/queries"

export const metadata: Metadata = { title: "New list" }

export default async function NewListPage() {
  await requireUser()
  return (
    <>
      <PageHeader title="New list" description="Make your own peak list and track it like the built-in ones." />
      <CustomListForm peaks={peakOptions()} lists={listLists().map((l) => ({ slug: l.slug, label: l.short_name || l.name }))} />
    </>
  )
}
