"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PeakPicker, type PickerList, type PickerPeak } from "@/components/peak-picker"
import { api } from "@/lib/client/api"

export type CustomListInitial = { slug: string; name: string; description: string; region: string; peakIds: number[] }

/** Create or edit a custom peak list. Peaks come from the existing peak catalogue. */
export function CustomListForm({ peaks: initialPeaks, lists, initial }: { peaks: PickerPeak[]; lists: PickerList[]; initial?: CustomListInitial }) {
  const router = useRouter()
  const [name, setName] = React.useState(initial?.name ?? "")
  const [description, setDescription] = React.useState(initial?.description ?? "")
  const [region, setRegion] = React.useState(initial?.region ?? "")
  const [peaks, setPeaks] = React.useState(initialPeaks)
  const hasTrails = React.useMemo(() => peaks.some((p) => p.kind === "trail"), [peaks])
  const byId = React.useMemo(() => new Map(peaks.map((p) => [p.id, p])), [peaks])
  const [chosen, setChosen] = React.useState<PickerPeak[]>(() => (initial?.peakIds ?? []).flatMap((id) => byId.get(id) ?? []))
  const [pending, setPending] = React.useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return toast.error("Give the list a name")
    if (!chosen.length) return toast.error("Add at least one peak")
    setPending(true)
    try {
      const body = { name, description: description || null, region: region || null, peakIds: chosen.map((p) => p.id) }
      const res = initial
        ? await api<{ list: { slug: string } }>(`/api/v1/lists/${initial.slug}`, { method: "PATCH", body })
        : await api<{ list: { slug: string } }>("/api/v1/lists", { method: "POST", body })
      toast.success(initial ? "List saved" : "List created")
      router.push(`/lists/${res.list.slug}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the list")
      setPending(false)
    }
  }

  async function remove() {
    if (!initial) return
    setPending(true)
    try {
      await api(`/api/v1/lists/${initial.slug}`, { method: "DELETE" })
      toast.success("List deleted")
      router.replace("/lists")
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete the list")
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} className="flex max-w-2xl flex-col gap-6">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="cl-name">Name</FieldLabel>
          <Input id="cl-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. Local favorites" className="h-10 md:h-8" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="cl-desc">Description (optional)</FieldLabel>
          <Textarea id="cl-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
        </Field>
        <Field>
          <FieldLabel htmlFor="cl-region">Group (optional)</FieldLabel>
          <Input id="cl-region" value={region} onChange={(e) => setRegion(e.target.value)} maxLength={80} placeholder="Custom" className="h-10 md:h-8" />
          <FieldDescription>Lists with the same group are shown together on the Lists page.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>Peaks</FieldLabel>
          <PeakPicker peaks={peaks} lists={lists} value={chosen} onChange={setChosen} unmatched={[]} onRemoveUnmatched={() => {}} />
          {hasTrails && (
            <>
              <FieldLabel className="mt-2">Trails</FieldLabel>
              <PeakPicker kind="trail" peaks={peaks} lists={lists} value={chosen} onChange={setChosen} unmatched={[]} onRemoveUnmatched={() => {}} />
            </>
          )}
          <NewPeak
            onCreated={(p) => {
              setPeaks((cur) => [p, ...cur])
              setChosen((cur) => [...cur, p])
            }}
          />
          <FieldDescription>
            {chosen.length ? `${chosen.length} ${chosen.length === 1 ? "peak" : "peaks"} on this list.` : "Pick from the peaks HikeLog knows, or add your own below."} Progress, compare and planned hikes work on it like any other list.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending} className="h-10 md:h-8">
          {pending && <Loader2Icon className="animate-spin" />} {initial ? "Save list" : "Create list"}
        </Button>
        <Button type="button" variant="outline" className="h-10 md:h-8" onClick={() => router.back()} disabled={pending}>
          Cancel
        </Button>
        {initial && (
          <AlertDialog>
            <AlertDialogTrigger render={<Button type="button" variant="destructive" className="ml-auto h-10 md:h-8" disabled={pending} />}>
              <Trash2Icon /> Delete list
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {initial.name}?</AlertDialogTitle>
                <AlertDialogDescription>The list goes away for everyone. Your logged hikes and peaks are not affected. This can&apos;t be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <Button variant="destructive" onClick={remove} disabled={pending}>
                  Delete list
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </form>
  )
}

type NewPeakResponse = { peak: { id: number; name: string; elevationFt: number | null; state: string | null; kind: "peak" | "trail" } }

/** Inline "add a mountain that isn't in HikeLog yet". The new peak is saved right away and added to the list being edited. */
function NewPeak({ onCreated }: { onCreated: (p: PickerPeak) => void }) {
  const [open, setOpen] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [f, setF] = React.useState({ name: "", kind: "peak", elevation: "", state: "", lat: "", lon: "" })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((cur) => ({ ...cur, [k]: e.target.value }))

  async function add() {
    if (!f.name.trim()) return toast.error("Give it a name")
    const num = (v: string) => (v.trim() === "" ? null : Number(v))
    const elevationFt = num(f.elevation), lat = num(f.lat), lon = num(f.lon)
    if ([elevationFt, lat, lon].some((n) => n !== null && !Number.isFinite(n))) return toast.error("Elevation and coordinates must be numbers")
    if (elevationFt !== null && !Number.isInteger(elevationFt)) return toast.error("Elevation is in whole feet")
    setBusy(true)
    try {
      const { peak } = await api<NewPeakResponse>("/api/v1/peaks", {
        method: "POST",
        body: { name: f.name, kind: f.kind, elevationFt, state: f.state || null, lat, lon },
      })
      onCreated({ id: peak.id, name: peak.name, elevationFt: peak.elevationFt, state: peak.state, lists: [], kind: peak.kind })
      toast.success(`${peak.name} added to this list`)
      setF({ name: "", kind: f.kind, elevation: "", state: f.state, lat: "", lon: "" })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't add it")
    } finally {
      setBusy(false)
    }
  }

  if (!open)
    return (
      <Button type="button" variant="ghost" className="h-10 w-fit md:h-8" onClick={() => setOpen(true)}>
        <PlusIcon /> Add a mountain that isn&apos;t listed
      </Button>
    )
  return (
    <div className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <div className="text-sm font-medium">New mountain or trail</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input aria-label="Name" placeholder="Name" value={f.name} onChange={set("name")} maxLength={120} className="h-10 sm:col-span-2 md:h-8" />
        <div className="flex gap-2 sm:col-span-2" role="radiogroup" aria-label="Type">
          {(["peak", "trail"] as const).map((k) => (
            <Button key={k} type="button" role="radio" aria-checked={f.kind === k} variant={f.kind === k ? "secondary" : "outline"} className="h-10 md:h-8" onClick={() => setF((cur) => ({ ...cur, kind: k }))}>
              {k === "peak" ? "Peak" : "Trail"}
            </Button>
          ))}
        </div>
        <Input aria-label="Elevation in feet" placeholder="Elevation (ft), optional" inputMode="numeric" value={f.elevation} onChange={set("elevation")} className="h-10 md:h-8" />
        <Input aria-label="State or region" placeholder="State / region, optional" value={f.state} onChange={set("state")} maxLength={40} className="h-10 md:h-8" />
        <Input aria-label="Latitude" placeholder="Latitude, optional" inputMode="decimal" value={f.lat} onChange={set("lat")} className="h-10 md:h-8" />
        <Input aria-label="Longitude" placeholder="Longitude, optional" inputMode="decimal" value={f.lon} onChange={set("lon")} className="h-10 md:h-8" />
      </div>
      <div className="flex gap-2">
        <Button type="button" onClick={add} disabled={busy} className="h-10 md:h-8">
          {busy && <Loader2Icon className="animate-spin" />} Add to list
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)} className="h-10 md:h-8">
          Done
        </Button>
      </div>
    </div>
  )
}
