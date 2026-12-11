import type { Metadata } from "next"
import Link from "next/link"
import { GitCompareArrowsIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { PeoplePanel } from "@/components/settings/people-panel"
import { Section } from "@/components/settings/section"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { avatarUrl } from "@/lib/avatars"
import { fmtDate, initials, pct } from "@/lib/format"
import { allListsProgress } from "@/lib/progress"
import { listPeople, requireUser, trackedPeople } from "@/lib/queries"

export const metadata: Metadata = { title: "People" }

export default async function PeoplePage() {
  const user = await requireUser()
  const everyone = listPeople()
  const people = trackedPeople(everyone, user.person_id)
  const partners = everyone.length - people.length
  const headline = ["nh-48", "ne-67"]
  return (
    <>
      <PageHeader
        title="People"
        description={partners > 0 ? `People you track progress for. ${partners} hiking ${partners === 1 ? "partner is" : "partners are"} only recorded on hikes (see Manage).` : "People you track progress for."}
        actions={
          <>
            <Button variant="outline" className="h-10 md:h-8" nativeButton={false} render={<Link href="/compare" />}>
              <GitCompareArrowsIcon /> Compare
            </Button>
          </>
        }
      />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {people.map((p) => {
          const prog = allListsProgress(p.id, "all").filter((r) => headline.includes(r.list.slug))
          return (
            <li key={p.id} className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  {avatarUrl(p.user_id) && <AvatarImage src={avatarUrl(p.user_id)!} alt="" />}
                  <AvatarFallback>{initials(p.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{p.name}</span>
                    {p.username && <Badge variant="secondary">Has login</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground tnum">
                    {p.hikes} {p.hikes === 1 ? "hike" : "hikes"}
                    {p.last_hike && ` · last ${fmtDate(p.last_hike)}`}
                  </div>
                </div>
              </div>
              {prog.length > 0 && (
                <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm tnum">
                  {prog.map((r) => (
                    <div key={r.list.id} className="flex items-baseline gap-1.5">
                      <dt className="text-muted-foreground">{r.list.short_name ?? r.list.name}</dt>
                      <dd className="font-medium">
                        {r.completed}/{r.total} <span className="text-xs font-normal text-muted-foreground">{pct(r.completed, r.total)}%</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="h-9 md:h-7" nativeButton={false} render={<Link href={`/lists?person=${p.id}`} />}>
                  Lists
                </Button>
                <Button variant="outline" size="sm" className="h-9 md:h-7" nativeButton={false} render={<Link href={`/hikes?person=${p.id}`} />}>
                  Hikes
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="max-w-3xl">
        <Section id="manage" title="Add or merge people" description="Add friends before they have a login, rename someone, or merge duplicates.">
          <PeoplePanel people={people.map((p) => ({ id: p.id, name: p.name, username: p.username, hikes: p.hikes, canCompare: p.can_compare }))} />
        </Section>
      </div>
    </>
  )
}
