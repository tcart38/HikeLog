"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useParamSetter } from "@/components/url-controls"

/** Search box and "show finished" switch for the trail list. State lives in the URL (?q=, ?finished=1). */
export function TrailFilters({ query, showFinished, finishedCount }: { query: string; showFinished: boolean; finishedCount: number }) {
  const { set } = useParamSetter()
  const [text, setText] = React.useState(query)
  React.useEffect(() => {
    if (text.trim().toLowerCase() === query) return
    const t = setTimeout(() => set({ q: text.trim() || null, all: null }), 300)
    return () => clearTimeout(t)
  }, [text, query, set])
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <div className="relative md:w-72">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search trails" aria-label="Search trails" className="h-10 pl-9 md:h-8" />
      </div>
      <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium md:min-h-8">
        <Switch checked={showFinished} onCheckedChange={(c) => set({ finished: c ? "1" : null, all: null })} />
        Show finished
        <span className="font-normal text-muted-foreground tnum">({finishedCount})</span>
      </label>
    </div>
  )
}
