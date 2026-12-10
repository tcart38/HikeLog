"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, Trash2Icon } from "lucide-react"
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
export function CustomListForm({ peaks, lists, initial }: { peaks: PickerPeak[]; lists: PickerList[]; initial?: CustomListInitial }) {
  const router = useRouter()
  const [name, setName] = React.useState(initial?.name ?? "")
  const [description, setDescription] = React.useState(initial?.description ?? "")
  const [region, setRegion] = React.useState(initial?.region ?? "")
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
          <FieldDescription>
            {chosen.length ? `${chosen.length} ${chosen.length === 1 ? "peak" : "peaks"} on this list.` : "Pick from the peaks HikeLog already knows."} Progress, compare and planned hikes work on it like any other list.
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
