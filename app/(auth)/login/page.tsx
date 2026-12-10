import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { AuthForm } from "@/components/auth-form"
import { UserPicker } from "@/components/user-picker"
import { authMode, listUsers, selfSignupEnabled, userCount } from "@/lib/auth"
import { listPeople, getUser } from "@/lib/queries"

export const metadata: Metadata = { title: "Sign in" }
export const dynamic = "force-dynamic"

export default async function LoginPage() {
  if (await getUser()) redirect("/")
  if (userCount() === 0) redirect("/setup")
  if (authMode() === "users") {
    const people = listPeople()
    const users = listUsers().map((u) => ({
      id: u.id,
      username: u.username,
      isAdmin: !!u.is_admin,
      name: people.find((p) => p.id === u.person_id)?.name ?? u.username,
    }))
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-xl font-semibold tracking-tight">Who&apos;s hiking?</h1>
          <p className="text-sm text-muted-foreground">Pick your account. There are no passwords on this HikeLog.</p>
        </div>
        <UserPicker users={users} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">Welcome back. Pick up where you left off.</p>
      </div>
      <AuthForm mode="login" />
      {authMode() === "password" && selfSignupEnabled() && (
        <p className="text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
            Create account
          </Link>
        </p>
      )}
    </div>
  )
}
