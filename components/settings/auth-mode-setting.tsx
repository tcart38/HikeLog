"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Field, FieldLabel } from "@/components/ui/field"
import { api } from "@/lib/client/api"

type Mode = "password" | "users" | "none"

const OPTIONS: { value: Mode; title: string; body: string }[] = [
  {
    value: "password",
    title: "Users with passwords",
    body: "Everyone signs in with a username and password. The safest choice, and the default.",
  },
  {
    value: "users",
    title: "Several users, no passwords",
    body: "The sign-in page becomes a “who’s hiking?” picker. Anyone who can open the app can pick any account, admins included.",
  },
  {
    value: "none",
    title: "No sign-in at all",
    body: "Opening the app is enough. Everyone acts as one admin account, so anyone who can reach it can change settings.",
  },
]

export function AuthModeSetting({
  mode,
  savedMode,
  locked,
  noAuthUserId,
  hasPassword,
  admins,
}: {
  mode: Mode
  savedMode: Mode
  locked: boolean
  noAuthUserId: number | null
  hasPassword: boolean
  admins: { id: number; name: string }[]
}) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)

  async function save(body: { mode?: Mode; noAuthUserId?: number }, message: string) {
    setPending(true)
    try {
      await api("/api/v1/settings/auth-mode", { method: "PUT", body })
      toast.success(message)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the setting.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {locked && (
        <Alert>
          <AlertDescription>
            The mode is fixed by the <code>AUTH_MODE</code> environment variable (currently <code>{mode}</code>), so it can&apos;t be changed here. Remove the variable and restart to use the saved setting
            ({OPTIONS.find((o) => o.value === savedMode)?.title.toLowerCase()}).
          </AlertDescription>
        </Alert>
      )}
      <div role="radiogroup" aria-label="Sign-in mode" className="flex flex-col gap-2">
        {OPTIONS.map((o) => {
          const blocked = o.value === "password" && !hasPassword && mode !== "password"
          return (
            <label
              key={o.value}
              className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl px-4 py-3 ring-1 ring-foreground/10 has-checked:bg-muted/50 has-checked:ring-foreground/30 has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type="radio"
                name="auth-mode"
                value={o.value}
                checked={mode === o.value}
                disabled={pending || locked || blocked}
                onChange={() => save({ mode: o.value }, `Sign-in mode: ${o.title.toLowerCase()}`)}
                className="mt-1 size-4 accent-primary"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{o.title}</span>
                <span className="text-xs text-muted-foreground">{o.body}</span>
                {blocked && <span className="text-xs text-destructive">Set a password for your own account first, so you can&apos;t lock yourself out.</span>}
              </span>
            </label>
          )
        })}
      </div>
      {mode === "none" && admins.length > 0 && (
        <Field>
          <FieldLabel htmlFor="no-auth-user">Everyone acts as</FieldLabel>
          <select
            id="no-auth-user"
            value={noAuthUserId ?? ""}
            disabled={pending}
            onChange={(e) => save({ noAuthUserId: Number(e.target.value) }, "Default account changed")}
            className="h-11 w-full max-w-xs rounded-lg border border-input bg-transparent px-3 text-sm md:h-8"
          >
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <p className="text-xs text-muted-foreground">
        Locked out? Start the app with <code>AUTH_MODE=none</code> to get back in, fix things here, then remove it.
      </p>
    </div>
  )
}
