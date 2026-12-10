import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CustomListForm } from "@/components/custom-list-form"
import { PageHeader } from "@/components/page-header"
import { getList, listLists, listPeaks } from "@/lib/progress"
import { peakOptions, requireUser } from "@/lib/queries"

export const metadata: Metadata = { title: "Edit list" }

export default async function EditListPage({ params }: PageProps<"/lists/[slug]/edit">) {
  await requireUser()
  const { slug } = await params
  const list = getList(slug)
  if (!list || !list.is_custom) notFound()
  return (
    <>
      <PageHeader title={`Edit ${list.name}`} />
      <CustomListForm
        peaks={peakOptions()}
        lists={listLists().map((l) => ({ slug: l.slug, label: l.short_name || l.name }))}
        initial={{ slug, name: list.name, description: list.description ?? "", region: list.region === "Custom" ? "" : (list.region ?? ""), peakIds: listPeaks(list.id).map((p) => p.id) }}
      />
    </>
  )
}
