"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { initials } from "@/lib/format"

const MAX_BYTES = 8 * 1024 * 1024

/** Upload or remove your own profile photo. The server crops it square and strips location data. */
export function ProfilePhoto({ userId, name, initialUrl }: { userId: number; name: string; initialUrl: string | null }) {
  const router = useRouter()
  const input = React.useRef<HTMLInputElement>(null)
  const [url, setUrl] = React.useState(initialUrl)
  const [busy, setBusy] = React.useState(false)

  async function upload(file: File) {
    if (file.size > MAX_BYTES) return toast.error("That photo is over 8 MB.")
    setBusy(true)
    try {
      const res = await fetch(`/api/v1/users/${userId}/avatar`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? `Upload failed (${res.status})`)
      setUrl(data.avatarUrl)
      toast.success("Profile photo updated")
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed")
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }

  async function remove() {
    setBusy(true)
    try {
      const res = await fetch(`/api/v1/users/${userId}/avatar`, { method: "DELETE", credentials: "same-origin" })
      if (!res.ok) throw new Error("Could not remove it")
      setUrl(null)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove it")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-16 text-lg">
        {url && <AvatarImage src={url} alt={`${name}'s profile photo`} />}
        <AvatarFallback className="text-lg">{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" aria-label="Profile photo" tabIndex={-1} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <Button type="button" variant="outline" className="h-10 md:h-8" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
          {url ? "Change photo" : "Upload photo"}
        </Button>
        {url && (
          <Button type="button" variant="ghost" className="h-10 text-destructive md:h-8" disabled={busy} onClick={remove}>
            <Trash2Icon /> Remove
          </Button>
        )}
      </div>
    </div>
  )
}
