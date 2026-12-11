import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRightIcon,
  BarChart3Icon,
  GitCompareArrowsIcon,
  PlusIcon,
} from "lucide-react"

import { EmptyHikes } from "@/components/empty-hikes"
import { HikeCard } from "@/components/hike-parts"
import { PageHeader } from "@/components/page-header"
import { ProgressBar } from "@/components/progress-bar"
import { ParamToggle } from "@/components/url-controls"
import { Button } from "@/components/ui/button"
import { one } from "@/lib/format"
import { listHikes } from "@/lib/hikes"
import { UserPrefs, listVisibility } from "@/lib/prefs"
import { allListsProgress, listLists, MODES, type Mode } from "@/lib/progress"
import { hikeCount, listPeople, requireUser } from "@/lib/queries"
import { dashboardHighlights } from "@/lib/stats"

export const metadata: Metadata = { title: "Dashboard" }

const DASH_MODES_ALL = [
  { value: "all", label: "All" },
  { value: "winter", label: "Winter" },
  { value: "season", label: "Four-season" },
  { value: "grid", label: "Grid" },
]

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  const user = await requireUser()
  const sp = await searchParams
  const prefs = new UserPrefs(user.id)
  // Offer only the modes some list still has turned on (Settings > Lists).
  const allLists = listLists()
  const DASH_MODES = DASH_MODES_ALL.filter((m) => allLists.some((l) => prefs.views(l.slug).includes(m.value as never)))
  if (!DASH_MODES.length) DASH_MODES.push(DASH_MODES_ALL[0])
  const q = one(sp.mode) as Mode
  const mode: Mode = (DASH_MODES.some((m) => m.value === q) && MODES.includes(q) ? q : DASH_MODES[0].value) as Mode
  const people = listPeople()
  const me = people.find((p) => p.id === user.person_id)
  const others = people.filter((p) => p.id !== me?.id)
  const comparable = others.filter((p) => p.can_compare)
  const total = hikeCount()

  const vis = listVisibility(prefs, me?.id ?? null)
  const progress = me
    ? allListsProgress(me.id, mode).filter((r) => vis.visible(r.list.slug) && prefs.views(r.list.slug).includes(mode as never))
    : []
  const units = mode === "season" ? 4 : mode === "grid" ? 12 : 1
  const pctOf = (r: (typeof progress)[number]) =>
    r.creditsTotal ? r.credits / r.creditsTotal : 0
  const active = progress
    .filter((r) => r.credits > 0)
    .sort((a, b) => pctOf(b) - pctOf(a))
  // Nothing tracked in this mode yet: show whichever lists are turned on so there is still somewhere to go.
  const shown = (active.length ? active : progress).slice(0, 8)
  const recent = me
    ? listHikes({ personId: me.id, limit: 5 }).hikes
    : listHikes({ limit: 5 }).hikes

  const hl = me && total > 0 ? dashboardHighlights(me.id) : null
  const thisYear = new Date().getFullYear()

  const greeting = me ? `Hi, ${me.name.split(" ")[0]}` : "Dashboard"

  return (
    <>
      <PageHeader
        title={greeting}
        description="Where your lists stand and what you did last."
        actions={
          <Button
            size="lg"
            className="hidden h-9 md:inline-flex"
            nativeButton={false}
            render={<Link href="/hikes/new" />}
          >
            <PlusIcon /> Log a hike
          </Button>
        }
      />

      {total === 0 ? (
        <EmptyHikes />
      ) : (
        <>
          {hl && (
            <Link
              href={`/stats?person=${me!.id}`}
              aria-label="Open full stats"
              className="group grid grid-cols-3 divide-x rounded-xl ring-1 ring-foreground/10 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex min-w-0 flex-col gap-0.5 p-3 md:p-4">
                <span className="truncate text-xs text-muted-foreground">
                  Peaks in {thisYear}
                </span>
                <span className="tnum text-2xl font-semibold">
                  {hl.peaksThisYear}
                </span>
                <span className="tnum truncate text-[11px] text-muted-foreground">
                  {hl.peaksLastYear
                    ? `${hl.peaksThisYear - hl.peaksLastYear >= 0 ? "+" : "\u2212"}${Math.abs(hl.peaksThisYear - hl.peaksLastYear)} vs ${thisYear - 1}`
                    : `${hl.uniquePeaks} all time`}
                </span>
              </div>
              <div className="flex min-w-0 flex-col gap-0.5 p-3 md:p-4">
                <span className="truncate text-xs text-muted-foreground">
                  Closest to done
                </span>
                <span className="tnum text-2xl font-semibold">
                  {hl.nextUp ? hl.nextUp.remaining : "\u2014"}
                </span>
                <span className="text-[11px] leading-tight text-muted-foreground">
                  {hl.nextUp
                    ? `to go on ${hl.nextUp.shortName}`
                    : "no list started"}
                </span>
              </div>
              <div className="flex min-w-0 flex-col gap-0.5 p-3 md:p-4">
                <span className="truncate text-xs text-muted-foreground">
                  Top partner
                </span>
                <span className="truncate text-2xl font-semibold">
                  {hl.topPartner ? hl.topPartner.name.split(" ")[0] : "\u2014"}
                </span>
                <span className="tnum flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                  {hl.topPartner
                    ? `${hl.topPartner.hikes} hikes`
                    : "hike together"}{" "}
                  <BarChart3Icon className="ml-auto size-3.5 shrink-0 text-primary" />
                </span>
              </div>
            </Link>
          )}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section
              className="flex min-w-0 flex-col gap-3"
              aria-labelledby="progress-h"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="progress-h" className="text-base font-medium">
                  Your progress
                </h2>
                <ParamToggle
                  param="mode"
                  label="Progress mode"
                  value={mode}
                  options={DASH_MODES}
                />
              </div>
              {shown.length ? (
                <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
                  {shown.map((r) => (
                    <li key={r.list.id}>
                      <Link
                        href={`/lists/${r.list.slug}${mode === "all" ? "" : `?view=${mode}`}`}
                        className="flex min-h-16 flex-col justify-center gap-2 px-4 py-3 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate font-medium">
                            {r.list.name}
                          </span>
                          <span className="tnum shrink-0 text-sm">
                            <span className="font-semibold">
                              {units > 1 ? r.credits : r.completed}
                            </span>
                            <span className="text-muted-foreground">
                              {" "}
                              / {units > 1 ? r.creditsTotal : r.total}
                            </span>
                          </span>
                        </div>
                        <ProgressBar
                          done={units > 1 ? r.credits : r.completed}
                          total={units > 1 ? r.creditsTotal : r.total}
                          label={`${r.list.name} progress`}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                  No lists to show yet.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                  href="/lists"
                  className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  Your lists <ArrowRightIcon className="size-3.5" />
                </Link>
                {comparable.length > 0 && (
                  <Link
                    href={`/compare?list=nh-48&mode=winter&people=${[me?.id, comparable[0].id].filter(Boolean).join(",")}`}
                    className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    <GitCompareArrowsIcon className="size-4" /> What do{" "}
                    {me?.name.split(" ")[0] ?? "we"} and{" "}
                    {comparable[0].name.split(" ")[0]} both still need?
                  </Link>
                )}
              </div>
            </section>

            <section
              className="flex min-w-0 flex-col gap-3"
              aria-labelledby="recent-h"
            >
              <div className="flex items-center justify-between">
                <h2 id="recent-h" className="text-base font-medium">
                  Recent hikes
                </h2>
                <Link
                  href="/hikes"
                  className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  All hikes <ArrowRightIcon className="size-3.5" />
                </Link>
              </div>
              <ul className="flex flex-col gap-2">
                {recent.map((h) => (
                  <li key={h.id}>
                    <HikeCard h={h} />
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  )
}
