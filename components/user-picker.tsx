"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { FieldError } from "@/components/ui/field"
import { api } from "@/lib/client/api"
import { initials } from "@/lib/format"

type Option = { id: number; name: string; username: string; isAdmin: boolean }

/** "Who's hiking?" sign-in for the no-password multi-user mode. */
export function UserPicker({ users }: { users: Option[] }) {
  const router = useRouter()
  const [pendingId, setPendingId] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  async function pick(u: Option) {
    setPendingId(u.id)
    setError(null)
    try {
      await api("/api/auth/switch", { body: { userId: u.id } })
      router.replace("/")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.")
      setPendingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
        {users.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              onClick={() => pick(u)}
              disabled={pendingId !== null}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none disabled:opacity-60"
            >
              <Avatar>
                <AvatarFallback>{initials(u.name)}</AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{u.name}</span>
                <span className="text-xs text-muted-foreground">@{u.username}</span>
              </span>
              {u.isAdmin && <Badge variant="secondary">Admin</Badge>}
              {pendingId === u.id && <Loader2Icon className="animate-spin" />}
            </button>
          </li>
        ))}
      </ul>
      {error && <FieldError role="alert">{error}</FieldError>}
    </div>
  )
}
