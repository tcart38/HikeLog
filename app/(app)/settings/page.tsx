import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { ProfilePhoto } from "@/components/settings/profile-photo"
import { PasswordForm } from "@/components/settings/password-form"
import { Section } from "@/components/settings/section"
import { AuthModeSetting } from "@/components/settings/auth-mode-setting"
import { SignupSetting } from "@/components/settings/signup-setting"
import { UsersPanel } from "@/components/settings/users-panel"
import { authMode, authModeLocked, hasPassword, listUsers, noAuthUser, savedAuthMode, selfSignupEnabled } from "@/lib/auth"
import { avatarUrl } from "@/lib/avatars"
import { APP_VERSION } from "@/lib/version"
import { listPeople, requireUser } from "@/lib/queries"

export const metadata: Metadata = { title: "Account" }

export default async function SettingsPage() {
  const user = await requireUser()
  const people = listPeople()
  const me = people.find((p) => p.id === user.person_id)
  const users = listUsers()
  const mode = authMode()

  return (
    <>
      <PageHeader title="Account" description={`Signed in as ${me?.name ?? user.username} (@${user.username})${user.is_admin ? ", admin" : ""}`} />
      <div className="flex max-w-3xl flex-col gap-8">
        <Section id="photo" title="Profile photo" description="Shown in the account menu and on the People page. Everyone signed in can see it.">
          <ProfilePhoto userId={user.id} name={me?.name ?? user.username} initialUrl={avatarUrl(user.id)} />
        </Section>
        <Section id="password" title="Your password" description={mode === "password" ? undefined : "Not used in the current sign-in mode, but set one if you plan to switch back to passwords."}>
          <PasswordForm userId={user.id} />
        </Section>
        {user.is_admin ? (
          <Section
            id="sign-in"
            title="Sign-in"
            description="How people get into this HikeLog. Admins can always change this, whichever mode is on."
          >
            <AuthModeSetting
              mode={mode}
              savedMode={savedAuthMode()}
              locked={authModeLocked()}
              noAuthUserId={noAuthUser()?.id ?? null}
              hasPassword={hasPassword(user.id)}
              admins={users
                .filter((u) => u.is_admin)
                .map((u) => ({ id: u.id, name: people.find((p) => p.id === u.person_id)?.name ?? u.username }))}
            />
          </Section>
        ) : null}
        {user.is_admin && mode === "password" ? (
          <Section id="signup" title="Sign-up" description="Let people create their own account from the sign-in page, or keep it invite-only.">
            <SignupSetting enabled={selfSignupEnabled()} />
          </Section>
        ) : null}
        {user.is_admin ? (
          <Section
            id="users"
            title="Accounts"
            description={mode === "none" ? "Everyone acts as one admin account; the others are for when you switch the mode. Admins control the settings." : "Who can use this HikeLog, and which accounts are admins."}
          >
            <UsersPanel
              users={users.map((u) => ({ id: u.id, username: u.username, is_admin: u.is_admin, personName: people.find((p) => p.id === u.person_id)?.name ?? null }))}
              currentId={user.id}
              needsPassword={mode === "password"}
            />
          </Section>
        ) : null}
        <p className="text-xs text-muted-foreground">HikeLog v{APP_VERSION}</p>
      </div>
    </>
  )
}
