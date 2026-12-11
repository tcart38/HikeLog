import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { HikeForm } from "@/components/hike-form"
import { HikeMedia } from "@/components/hike-media"
import { PageHeader } from "@/components/page-header"
import { getHike } from "@/lib/hikes"
import { listMedia, publicMedia } from "@/lib/media"
import { appTimeZone } from "@/lib/seasons"
import { UserPrefs, trailListStarted } from "@/lib/prefs"
import { listLists } from "@/lib/progress"
import { listPeople, peakOptions, requireUser, todayLocal } from "@/lib/queries"

export const metadata: Metadata = { title: "Edit hike" }

export default async function EditHikePage({ params }: PageProps<"/hikes/[id]/edit">) {
  const user = await requireUser()
  const { id } = await params
  const hike = Number(id) ? getHike(Number(id)) : null
  if (!hike) notFound()
  const options = peakOptions()
  return (
    <>
      <PageHeader title="Edit hike" />
      <HikeForm
        today={todayLocal()}
        timeZone={appTimeZone()}
        peaks={options}
        showTrails={trailListStarted(new UserPrefs(user.id), user.person_id, options)}
        lists={listLists().map((l) => ({ slug: l.slug, label: l.short_name || l.name }))}
        people={listPeople().map((p) => ({ id: p.id, name: p.name }))}
        defaultPersonId={user.person_id}
        initial={{
          id: hike.id,
          date: hike.date,
          endDate: hike.endDate,
          title: hike.title,
          peakIds: hike.peaks.map((p) => p.id),
          unmatched: hike.unmatchedPeaks,
          participants: hike.participants.map((p) => ({ id: p.id, name: p.name, counts: p.counts })),
          conditions: hike.conditions,
          weather: hike.weather,
          trailConditions: hike.trailConditions,
          notes: hike.notes,
          distanceMi: hike.distanceMi,
          elevationGainFt: hike.elevationGainFt,
          durationMin: hike.durationMin,
          routeType: hike.routeType,
          otherLists: hike.otherLists,
        }}
      />
      <section className="flex max-w-3xl flex-col gap-3" aria-labelledby="media-h">
        <h2 id="media-h" className="text-base font-medium">
          Photos and videos
        </h2>
        <p className="text-sm text-muted-foreground">Added and removed right away, no need to save the form.</p>
        <HikeMedia
          hikeId={hike.id}
          items={listMedia(hike.id).map((m) => ({ id: m.id, kind: m.kind, name: m.original_name, size: m.size, url: `/api/v1/media/${m.id}`, thumbUrl: publicMedia(m).thumbUrl }))}
        />
      </section>
    </>
  )
}
