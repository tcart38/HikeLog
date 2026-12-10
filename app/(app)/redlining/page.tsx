import type { Metadata } from "next"
import Link from "next/link"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, InfoIcon, MapIcon, MapPinIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { ProgressBar } from "@/components/progress-bar"
import { DeleteNetworkButton } from "@/components/redlining/delete-network-button"
import { DownloadNetworkButton } from "@/components/redlining/download-button"
import { RedliningControls } from "@/components/redlining/redlining-controls"
import { TrailFilters } from "@/components/redlining/trail-filters"
import { ParamSelect } from "@/components/url-controls"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { networkCoverage, TRAIL_DONE_SHARE, trailProgress, type PersonCoverage, type TrailProgress } from "@/lib/coverage"
import { one } from "@/lib/format"
import { groupNotes, listNetworks, manualMarkCount } from "@/lib/networks"
import { listPeople, requireUser, trackedPeople } from "@/lib/queries"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Trail progress" }

const mi = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 })
const pctText = (p: number) => `${p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)}%`
const joinNames = (names: string[]) => (names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`)
const SORTS = ["name", "length", "pct", "left"] as const
type Sort = (typeof SORTS)[number]
const PAGE = 100

function PersonBars({ people, cov, total, compact }: { people: { id: number; name: string }[]; cov: PersonCoverage[]; total: number; compact?: boolean }) {
  return (
    <ul className="flex flex-col gap-2">
      {people.map((p) => {
        const c = cov.find((x) => x.personId === p.id)
        return (
          <li key={p.id} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{p.name}</span>
              <span className="text-muted-foreground tnum">
                <span className="font-semibold text-foreground">{pctText(c?.percent ?? 0)}</span>
                {compact ? "" : ` · ${mi(c?.coveredMi ?? 0)} of ${mi(total)} mi`}
              </span>
            </div>
            <ProgressBar done={c?.coveredMi ?? 0} total={total} label={`${p.name}: ${pctText(c?.percent ?? 0)}`} />
            {compact && <span className="text-xs text-muted-foreground tnum">{mi(c?.coveredMi ?? 0)} of {mi(total)} mi</span>}
          </li>
        )
      })}
    </ul>
  )
}

export default async function RedliningPage({ searchParams }: PageProps<"/redlining">) {
  const user = await requireUser()
  const sp = await searchParams
  const people = listPeople()
  const names = new Map(people.map((p) => [p.id, p.name]))
  const requested = (one(sp.people) ?? "").split(",").map(Number).filter((id) => names.has(id))
  const withLogin = people.filter((p) => p.user_id)
  const mine = people.find((p) => p.id === user.person_id)
  const defaults = (withLogin.length >= 2 ? withLogin.slice(0, 2) : mine ? [mine] : people.slice(0, 1)).map((p) => p.id)
  const ids = [...new Set(requested.length ? requested : defaults)]
  const selected = ids.map((id) => ({ id, name: names.get(id)! }))

  const networks = listNetworks()
  const notes = groupNotes()
  const netParam = one(sp.network)
  const cov = new Map(networks.filter((n) => n.fetched_at).map((n) => [n.slug, networkCoverage(n.id, ids)]))
  // Default to the downloaded region this person has hiked the most, so the page opens on something with progress in it.
  const mostHiked = [...networks.filter((n) => n.fetched_at)].sort((a, b) => (cov.get(b.slug)?.[0]?.coveredMi ?? 0) - (cov.get(a.slug)?.[0]?.coveredMi ?? 0))[0]
  const net = networks.find((n) => n.slug === netParam) ?? mostHiked ?? networks[0]
  const isAdmin = !!user.is_admin


  // detail for the selected network
  const sortParam = one(sp.sort) as Sort
  const sort: Sort = SORTS.includes(sortParam) ? sortParam : "left"
  const dir = one(sp.dir) === "asc" ? "asc" : one(sp.dir) === "desc" ? "desc" : sort === "name" ? "asc" : "desc"
  const showAll = one(sp.all) === "1"
  const showFinished = one(sp.finished) === "1"
  const query = (one(sp.q) ?? "").trim().toLowerCase()
  const trails: TrailProgress[] = net?.fetched_at ? trailProgress(net.id, ids) : []
  const lead = ids[0]
  const sorted = [...trails].sort((a, b) => {
    const v =
      sort === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true }) : sort === "length" ? a.lengthMi - b.lengthMi : sort === "left" ? a.neededByAllMi - b.neededByAllMi : (a.byPerson[lead]?.share ?? 0) - (b.byPerson[lead]?.share ?? 0)
    return (dir === "asc" ? v : -v) || a.name.localeCompare(b.name, undefined, { numeric: true })
  })
  const isFinished = (t: TrailProgress) => ids.every((id) => (t.byPerson[id]?.share ?? 0) >= TRAIL_DONE_SHARE)
  const finishedCount = sorted.filter(isFinished).length
  const matching = sorted.filter((t) => (showFinished || !isFinished(t)) && (!query || t.name.toLowerCase().includes(query)))
  const shown = showAll ? matching : matching.slice(0, PAGE)

  const href = (over: Record<string, string | null>) => {
    const q = new URLSearchParams()
    if (net) q.set("network", net.slug)
    if (requested.length) q.set("people", ids.join(","))
    q.set("sort", sort)
    q.set("dir", dir)
    if (showAll) q.set("all", "1")
    if (showFinished) q.set("finished", "1")
    if (query) q.set("q", query)
    for (const [k, v] of Object.entries(over)) {
      if (v === null) q.delete(k)
      else q.set(k, v)
    }
    return `/redlining?${q}`
  }
  const sortLink = (key: Sort, label: string, className?: string) => {
    const active = sort === key
    const nextDir = active ? (dir === "asc" ? "desc" : "asc") : key === "name" ? "asc" : "desc"
    return (
      <Link href={href({ sort: key, dir: nextDir })} className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground", className)} aria-label={`Sort by ${label}`}>
        {label}
        {active && (dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />)}
      </Link>
    )
  }

  // "both still need": group trails by exactly who has not finished them
  const doneBy = (t: TrailProgress, id: number) => (t.byPerson[id]?.share ?? 0) >= TRAIL_DONE_SHARE
  const needGroups = new Map<string, { missing: number[]; rows: TrailProgress[] }>()
  for (const t of trails) {
    const missing = ids.filter((id) => !doneBy(t, id))
    if (!missing.length) continue
    const k = missing.join(",")
    ;(needGroups.get(k) ?? needGroups.set(k, { missing, rows: [] }).get(k)!).rows.push(t)
  }
  const orderedGroups = [...needGroups.values()].sort((a, b) => b.missing.length - a.missing.length || a.missing[0] - b.missing[0])
  const everyone = orderedGroups.find((g) => g.missing.length === ids.length)
  const doneByAll = trails.filter((t) => ids.every((id) => doneBy(t, id)))
  const bothMi = trails.reduce((a, t) => a + t.neededByAllMi, 0)
  const n = ids.length

  const downloadedNets = networks.filter((x) => x.fetched_at)
  const pendingNets = networks.filter((x) => !x.fetched_at)
  const siblingsDownloaded = net?.group_slug ? downloadedNets.filter((x) => x.group_slug === net.group_slug) : []
  const regionLabel = (x: (typeof networks)[number]) => {
    const siblings = networks.filter((y) => y.group_slug === x.group_slug).length
    return siblings > 1 ? x.name : (notes[x.group_slug ?? ""]?.name ?? x.name)
  }
  const groupNote = net?.group_slug ? notes[net.group_slug]?.note : undefined

  return (
    <>
      <PageHeader
        title="Trail progress"
        description="How much of each region's trails you have hiked, and which ones are left."
        actions={
          <Button variant="outline" className="h-10 md:h-8" nativeButton={false} render={<Link href={`/map${net ? `?network=${net.slug}&person=${lead}` : ""}`} />}>
            <MapIcon /> View on map
          </Button>
        }
      />

      {networks.every((x) => !x.fetched_at) && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MapIcon />
            </EmptyMedia>
            <EmptyTitle>No trail data yet</EmptyTitle>
            <EmptyDescription>
              {isAdmin ? "Download a region below to start. It takes a minute and only needs doing once." : "Ask an admin to download a region first."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <div className="flex flex-col gap-3 rounded-xl p-3 ring-1 ring-foreground/10 md:flex-row md:flex-wrap md:items-center md:gap-6 md:p-4">
        <RedliningControls people={trackedPeople(people, user.person_id, ids).map((p) => ({ id: p.id, name: p.name }))} selected={ids} />
        {downloadedNets.length > 0 && (
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3">
            <span className="text-xs font-medium text-muted-foreground">Region</span>
            <ParamSelect
              param="network"
              label="Region"
              value={net?.slug ?? ""}
              options={downloadedNets.map((x) => ({ value: x.slug, label: `${regionLabel(x)} · ${pctText(cov.get(x.slug)?.find((y) => y.personId === lead)?.percent ?? 0)}` }))}
              className="w-full md:w-80"
            />
          </div>
        )}
      </div>

      {pendingNets.length > 0 && (
        <details className="group rounded-xl ring-1 ring-foreground/10">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
            <span>
              {pendingNets.length} more {pendingNets.length === 1 ? "region" : "regions"} available to download
              {!isAdmin && " (ask an admin)"}
            </span>
            {isAdmin && <span className="font-medium text-primary group-open:hidden">Show</span>}
            {isAdmin && <span className="hidden font-medium text-primary group-open:inline">Hide</span>}
          </summary>
          {isAdmin && (
            <ul className="flex flex-col divide-y px-4 pb-2">
              {pendingNets.map((x) => (
                <li key={x.slug} className="flex min-h-11 items-center justify-between gap-2 py-1.5 text-sm">
                  <span className="min-w-0 truncate">{x.name}</span>
                  <DownloadNetworkButton slug={x.slug} name={x.name} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </details>
      )}

      {/* Detail for the selected network */}
      {net && net.fetched_at && (
        <>
        {net?.fetched_at && (
          <section aria-labelledby="summary-h" className="flex flex-col gap-4 rounded-xl p-4 ring-1 ring-foreground/10 md:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="summary-h" className="text-base font-medium md:text-lg">
                {regionLabel(net)}
              </h2>
              <span className="text-sm text-muted-foreground tnum">
                {mi(net.total_length_mi)} mi · {net.trail_count.toLocaleString("en-US")} trails
              </span>
            </div>
            <PersonBars people={selected} cov={cov.get(net.slug) ?? []} total={net.total_length_mi} />
            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2">
                <DeleteNetworkButton slug={net.slug} name={regionLabel(net)} manualMarks={manualMarkCount([net.slug])} />
                {siblingsDownloaded.length > 1 && net.group_slug && (
                  <DeleteNetworkButton
                    slug={net.group_slug}
                    name={`all ${siblingsDownloaded.length} downloaded ${notes[net.group_slug]?.name ?? "region"} sections`}
                    manualMarks={manualMarkCount(siblingsDownloaded.map((x) => x.slug))}
                    label={`Delete all ${siblingsDownloaded.length} sections`}
                  />
                )}
              </div>
            )}
            <details className="group text-xs text-muted-foreground">
              <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <InfoIcon className="size-3.5" /> How is this counted?
              </summary>
              <p className="mt-2 max-w-prose">
                A GPS track on one of your hikes marks the trails it follows as hiked. A trail counts as done once {Math.round(TRAIL_DONE_SHARE * 100)}% or more of it is covered. You can also mark a trail by hand on the{" "}
                <Link href={`/map?network=${net.slug}&person=${lead}`} className="font-medium text-primary hover:underline">
                  map
                </Link>
                .
              </p>
            </details>
          </section>
        )}
          {n >= 2 && (
            <section aria-labelledby="both-h" className="flex flex-col gap-4 rounded-xl bg-primary/[0.06] p-4 ring-1 ring-primary/25 md:p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-4xl font-semibold tracking-tight text-primary tnum dark:text-done md:text-5xl">{mi(bothMi)}</span>
                <h2 id="both-h" className="text-base font-medium md:text-lg">
                  miles of {net.name} that {joinNames(selected.map((s) => s.name))} {n === 2 ? "both" : "all"} still need
                </h2>
              </div>
              {everyone ? (
                <>
                  <p className="text-sm text-muted-foreground tnum">
                    {everyone.rows.length} trails nobody has finished. The longest ones:
                  </p>
                  <ul className="grid grid-cols-1 divide-y rounded-lg bg-background ring-1 ring-foreground/10 md:grid-cols-2 md:divide-y-0 md:[&>li]:border-b xl:grid-cols-3">
                    {[...everyone.rows]
                      .sort((a, b) => b.neededByAllMi - a.neededByAllMi)
                      .slice(0, 12)
                      .map((t) => (
                        <li key={t.id} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 md:min-h-10">
                          <span className="min-w-0 truncate font-medium">{t.name}</span>
                          <span className="shrink-0 text-sm text-muted-foreground tnum">{t.neededByAllMi.toFixed(1)} mi left</span>
                        </li>
                      ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Every trail is finished by at least one of you.</p>
              )}
              {orderedGroups
                .filter((g) => g !== everyone)
                .map((g) => (
                  <details key={g.missing.join(",")} className="group">
                    <summary className="flex min-h-10 cursor-pointer list-none items-baseline gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                      {g.missing.length === 1 ? `Only ${names.get(g.missing[0])} needs` : `${joinNames(g.missing.map((m) => names.get(m)!))} still need`}
                      <span className="font-normal text-muted-foreground tnum">{g.rows.length} trails</span>
                      <span className="font-normal text-primary group-open:hidden">Show</span>
                      <span className="hidden font-normal text-primary group-open:inline">Hide</span>
                    </summary>
                    <ul className="mt-1 grid grid-cols-1 divide-y rounded-lg bg-background ring-1 ring-foreground/10 md:grid-cols-2 md:divide-y-0 md:[&>li]:border-b xl:grid-cols-3">
                      {g.rows.slice(0, 30).map((t) => (
                        <li key={t.id} className="flex min-h-10 items-center justify-between gap-3 px-4 py-2">
                          <span className="min-w-0 truncate">{t.name}</span>
                          <span className="shrink-0 text-sm text-muted-foreground tnum">{t.lengthMi.toFixed(1)} mi</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              {doneByAll.length > 0 && <p className="text-xs text-muted-foreground tnum">{doneByAll.length} trails are done by everyone.</p>}
            </section>
          )}

          <section aria-labelledby="trails-h" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="trails-h" className="text-base font-medium">
                {showFinished ? "All trails" : "Trails left"} <span className="text-sm font-normal text-muted-foreground tnum">{matching.length.toLocaleString("en-US")}</span>
              </h2>
              <p className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><span className="inline-block size-2 rounded-full bg-done" /> Done ({Math.round(TRAIL_DONE_SHARE * 100)}%+ hiked)</span>
              </p>
            </div>
            <TrailFilters query={query} showFinished={showFinished} finishedCount={finishedCount} />
            {matching.length === 0 && (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>{query ? "No trails match that search" : trails.length === 0 ? "No trails in this region" : "Every trail here is finished"}</EmptyTitle>
                  <EmptyDescription>
                    {query ? "Try a shorter name, or switch on \"Show finished\"." : trails.length === 0 ? "Try re-downloading it, or pick another region." : "Switch on \"Show finished\" to see them."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {matching.length > 0 && (
              <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
                <div
                  className="hidden items-center gap-4 border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid"
                  style={{ gridTemplateColumns: `minmax(0,2fr) 5rem repeat(${ids.length}, minmax(0,1fr)) 5rem` }}
                >
                  {sortLink("name", "Trail")}
                  {sortLink("length", "Length", "justify-end")}
                  {selected.map((p, i) => (
                    <span key={p.id}>{i === 0 ? sortLink("pct", p.name) : p.name}</span>
                  ))}
                  {sortLink("left", "Left to hike", "justify-end text-right")}
                </div>
                <ul className="divide-y">
                  {shown.map((t) => {
                    const finished = isFinished(t)
                    const mapHref = `/map?network=${net.slug}&person=${lead}&trail=${t.id}`
                    return (
                      <li key={t.id} className="px-4 py-2.5 md:min-h-12">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 md:min-h-8 md:[grid-template-columns:var(--cols)]" style={{ ["--cols" as string]: `minmax(0,2fr) 5rem repeat(${ids.length}, minmax(0,1fr)) 5rem` }}>
                          <div className="flex min-w-0 items-baseline gap-2 md:order-1">
                            <Link href={mapHref} className="min-w-0 truncate text-sm font-medium hover:underline" title="Show on map">
                              {t.name}
                            </Link>
                            <MapPinIcon className="hidden size-3 shrink-0 translate-y-0.5 text-muted-foreground md:block" aria-hidden />
                            {t.neededByAllMi < t.lengthMi - 0.05 && <span className="shrink-0 text-xs text-muted-foreground tnum md:hidden">{t.lengthMi.toFixed(1)} mi</span>}
                          </div>
                          <span className="hidden text-sm text-muted-foreground tnum md:order-2 md:block md:text-right">{t.lengthMi.toFixed(1)} mi</span>
                          <span className={cn("text-right text-sm tnum md:order-4", finished ? "flex items-center justify-end gap-1 text-done" : "text-muted-foreground")}>
                            {finished ? <><CheckIcon className="size-3.5" /> Done</> : t.neededByAllMi > 0 ? `${t.neededByAllMi.toFixed(1)} mi left` : "Partly done"}
                          </span>
                          <div className="col-span-2 flex flex-col gap-1 md:contents">
                            {selected.map((p) => {
                              const c = t.byPerson[p.id]
                              return (
                                <div key={p.id} className="flex items-center gap-2 md:order-3" title={`${p.name}: ${c.coveredMi} mi`}>
                                  {selected.length > 1 && <span className="w-12 shrink-0 truncate text-xs text-muted-foreground md:hidden">{p.name}</span>}
                                  <ProgressBar done={c.percent} total={100} label={`${p.name} on ${t.name}`} className="min-w-0 flex-1" />
                                  <span className={cn("w-9 shrink-0 text-right text-xs tnum", c.share >= TRAIL_DONE_SHARE ? "font-medium text-done" : "text-muted-foreground")}>{c.percent}%</span>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {!showAll && matching.length > PAGE && (
              <Link href={href({ all: "1" })} className="text-sm font-medium text-primary hover:underline">
                Show all {matching.length.toLocaleString("en-US")} trails
              </Link>
            )}
          </section>
        </>
      )}
      {groupNote && (
        <details className="group rounded-xl ring-1 ring-foreground/10">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <InfoIcon className="size-4 text-muted-foreground" /> Where this data comes from
          </summary>
          <p className="px-4 pb-3 text-sm text-muted-foreground">{groupNote}</p>
        </details>
      )}
    </>
  )
}
