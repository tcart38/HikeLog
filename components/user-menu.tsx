"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftRightIcon, LogOutIcon, SettingsIcon, UsersIcon } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api } from "@/lib/client/api"
import { initials } from "@/lib/format"

export function UserMenu({ name, username, avatarUrl, authMode = "password" }: { name: string; username: string; avatarUrl?: string | null; authMode?: "password" | "users" | "none" }) {
  const router = useRouter()
  async function signOut() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {})
    router.replace("/login")
    router.refresh()
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu" />}>
        <Avatar size="sm">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col">
            <span className="text-sm font-medium text-foreground">{name}</span>
            <span>@{username}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/people" />}>
          <UsersIcon /> People
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <SettingsIcon /> Settings
        </DropdownMenuItem>
        {authMode !== "none" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut}>
              {authMode === "users" ? <ArrowLeftRightIcon /> : <LogOutIcon />}
              {authMode === "users" ? "Switch user" : "Sign out"}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
