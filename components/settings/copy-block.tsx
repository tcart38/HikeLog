"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/** Read-only monospace text with a copy button. */
export function CopyBlock({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.")
    }
  }
  return (
    <div className="flex items-start gap-2">
      <code className="min-w-0 flex-1 rounded-lg border bg-muted px-3 py-2 font-mono text-xs break-all whitespace-pre-wrap select-all">{text}</code>
      <Button type="button" variant="outline" size="icon" className="size-10 shrink-0 md:size-8" onClick={copy} aria-label={`Copy ${label}`}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  )
}
