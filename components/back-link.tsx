"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

/** "Back" that returns to wherever the person came from, falling back to a fixed page when opened directly. */
export function BackLink({ fallbackHref, fallbackLabel }: { fallbackHref: string; fallbackLabel: string }) {
  const router = useRouter()
  return (
    <Link
      href={fallbackHref}
      onClick={(e) => {
        if (typeof window !== "undefined" && window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
          e.preventDefault()
          router.back()
        }
      }}
      className="inline-flex min-h-9 w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" /> Back<span className="sr-only"> to {fallbackLabel}</span>
    </Link>
  )
}
