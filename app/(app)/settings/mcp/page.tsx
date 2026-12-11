import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"

import { PageHeader } from "@/components/page-header"
import { CopyBlock } from "@/components/settings/copy-block"
import { Section } from "@/components/settings/section"
import { Badge } from "@/components/ui/badge"
import { baseUrl } from "@/lib/api"
import { MCP_TOOLS } from "@/lib/mcp-info"
import { requireUser } from "@/lib/queries"

export const metadata: Metadata = { title: "MCP" }
export const dynamic = "force-dynamic"

export default async function SettingsMcpPage() {
  await requireUser()
  const url = `${baseUrl(new Request("http://localhost/", { headers: await headers() }))}/mcp`
  const mcpToken = !!process.env.MCP_TOKEN?.trim()
  return (
    <>
      <PageHeader title="MCP" description="Connect an AI app such as Claude to HikeLog by URL, to look up hikes and progress or log a hike." />
      <Section id="url" title="Server URL" description="Add this as a remote (HTTP) MCP server in your AI app.">
        <div className="max-w-3xl">
          <CopyBlock text={url} label="MCP URL" />
        </div>
      </Section>
      <Section id="auth" title="Sign-in" description="The server needs a token, sent as an Authorization: Bearer header. Actions run as the token's owner.">
        <div className="flex max-w-3xl flex-col gap-3 text-sm">
          <p>
            Create a token under{" "}
            <Link href="/settings/api#tokens" className="font-medium underline underline-offset-4">
              API &amp; tokens
            </Link>{" "}
            (it is shown once).
          </p>
          <p className="flex items-center gap-2">
            Shared <code className="font-mono text-xs">MCP_TOKEN</code> environment variable:
            <Badge variant={mcpToken ? "default" : "secondary"}>{mcpToken ? "set" : "not set"}</Badge>
            <span className="text-muted-foreground">{mcpToken ? "also accepted, acts as the first admin" : "optional"}</span>
          </p>
        </div>
      </Section>
      <Section id="connect" title="Claude Code" description="Run this in a terminal, replacing the token.">
        <div className="max-w-3xl">
          <CopyBlock text={`claude mcp add --transport http hikelog ${url} --header "Authorization: Bearer hk_..."`} label="connect command" />
        </div>
      </Section>
      <Section id="tools" title="Tools" description="There is no delete tool.">
        <ul className="flex max-w-3xl flex-col divide-y rounded-xl border text-sm">
          {MCP_TOOLS.map((t) => (
            <li key={t.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
              <code className="font-mono text-xs font-medium">{t.name}</code>
              <span className="min-w-0 flex-1 text-muted-foreground">{t.description}</span>
              <Badge variant={t.write ? "default" : "outline"}>{t.write ? "writes" : "read-only"}</Badge>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
