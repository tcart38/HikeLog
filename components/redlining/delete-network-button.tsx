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
import { api } from "@/lib/client/api"

/** Admin action: remove a downloaded region (or every downloaded section of a group) and the progress computed from it. */
export function DeleteNetworkButton({ slug, name, manualMarks, label = "Delete region" }: { slug: string; name: string; manualMarks: number; label?: string }) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  async function del() {
    setPending(true)
    try {
      await api(`/api/v1/networks/${slug}`, { method: "DELETE" })
      toast.success(`${name} deleted`)
      setOpen(false)
      router.replace("/redlining")
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete it")
    } finally {
      setPending(false)
    }
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" className="h-10 md:h-8" />}>
        <Trash2Icon /> {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the downloaded trail data for {name} and the trail progress worked out from it. Your hikes and GPS tracks are not touched.
            {manualMarks > 0
              ? ` ${manualMarks} trail ${manualMarks === 1 ? "section" : "sections"} that were marked as hiked by hand will be lost and can't be recovered.`
              : ""}{" "}
            You can download it again later and progress from GPS tracks comes back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <Button variant="destructive" onClick={del} disabled={pending}>
            {pending && <Loader2Icon className="animate-spin" />} Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
