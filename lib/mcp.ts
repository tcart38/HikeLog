import "server-only"
import crypto from "node:crypto"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { camel } from "./api"
import { authenticate, type User } from "./auth"
import { all, get } from "./db"
import { getHike, hikeInputSchema, HikeError, listHikes, saveHike } from "./hikes"
import { listPeople } from "./people"
import { matchPeak, searchPeaks } from "./peaks/match"
import { allListsProgress, getList, listLists, listProgress, listPeaks, MODES, type Mode } from "./progress"
import { findPerson } from "./people"
import { APP_VERSION } from "./version"

/**
 * Who is calling the MCP endpoint.
 * 1. `Authorization: Bearer hk_...` (a HikeLog API token) or a session cookie: that user.
 * 2. `Authorization: Bearer <MCP_TOKEN>` when the MCP_TOKEN env var is set: acts as the first admin user.
 */
export async function authenticateMcp(req: Request): Promise<User | null> {
  const auth = await authenticate(req)
  if (auth) return auth.user
  const shared = process.env.MCP_TOKEN?.trim()
  const header = req.headers.get("authorization")
  if (shared && header?.toLowerCase().startsWith("bearer ")) {
    const given = Buffer.from(header.slice(7).trim())
    const want = Buffer.from(shared)
    if (given.length === want.length && crypto.timingSafeEqual(given, want)) {
      return get<User>("SELECT id, username, is_admin, person_id, created_at FROM users ORDER BY is_admin DESC, id LIMIT 1") ?? null
    }
  }
  return null
}

const text = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(camel(data), null, 2) }] })
const fail = (message: string) => ({ isError: true, content: [{ type: "text" as const, text: message }] })

function person(ref: string | undefined, user: User): number | string {
  if (ref) {
    const p = findPerson(ref)
    if (!p) return `Person not found: ${ref}`
    return p.id
  }
  return user.person_id ?? "No person specified and the caller has no linked person"
}

/** Build a fresh MCP server bound to the authenticated user (stateless: one per request). */
export function createMcpServer(user: User): McpServer {
  const server = new McpServer({ name: "hikelog", version: APP_VERSION })
  const modeSchema = z.enum(MODES as [Mode, ...Mode[]]).default("all").describe("Tracking mode: all, winter, spring, summer, fall, season, grid, snow, no_snow, mix")
  const ro = { readOnlyHint: true, openWorldHint: false }

  server.registerTool(
    "list_hikes",
    {
      title: "List hikes",
      description: "List logged hikes, newest first. Filter by date range, person, peak, peak list or free text.",
      inputSchema: {
        from: z.string().optional().describe("YYYY-MM-DD, inclusive"),
        to: z.string().optional().describe("YYYY-MM-DD, inclusive"),
        person: z.string().optional().describe("Person id or name"),
        peak: z.string().optional().describe("Peak id, slug or name"),
        list: z.string().optional().describe("Peak list slug, see list_peak_lists"),
        q: z.string().optional().describe("Text search"),
        limit: z.number().int().min(1).max(200).default(25),
        offset: z.number().int().min(0).default(0),
      },
      annotations: ro,
    },
    async (a) => {
      const f: Parameters<typeof listHikes>[0] = { from: a.from, to: a.to, q: a.q, limit: a.limit, offset: a.offset }
      if (a.person) {
        const p = findPerson(a.person)
        if (!p) return fail(`Person not found: ${a.person}`)
        f.personId = p.id
      }
      if (a.peak) {
        const m = matchPeak(a.peak)
        if (m.status !== "matched") return fail(`Peak not found or ambiguous: ${a.peak}`)
        f.peakId = m.peak.id
      }
      if (a.list) {
        if (!getList(a.list)) return fail(`List not found: ${a.list}`)
        f.listSlug = a.list
      }
      return text(listHikes(f))
    }
  )

  server.registerTool(
    "get_hike",
    { title: "Get a hike", description: "Full details of one hike by id.", inputSchema: { id: z.number().int() }, annotations: ro },
    async ({ id }) => {
      const h = getHike(id)
      return h ? text(h) : fail(`Hike not found: ${id}`)
    }
  )

  server.registerTool(
    "search_peaks",
    {
      title: "Search peaks",
      description: "Find peaks by name, optionally within one peak list. Without a query, returns the highest peaks.",
      inputSchema: {
        q: z.string().optional(),
        list: z.string().optional().describe("Peak list slug"),
        limit: z.number().int().min(1).max(200).default(25),
      },
      annotations: ro,
    },
    async ({ q, list, limit }) => {
      let ids: Set<number> | null = null
      let ranked: ReturnType<typeof listPeaks> | null = null
      if (list) {
        const l = getList(list)
        if (!l) return fail(`List not found: ${list}`)
        ranked = listPeaks(l.id)
        ids = new Set(ranked.map((p) => p.id))
      }
      if (q?.trim()) {
        let found = searchPeaks(q.trim(), 500)
        if (ids) found = found.filter((p) => ids!.has(p.id))
        return text({ peaks: found.slice(0, limit), total: found.length })
      }
      if (ranked) return text({ peaks: ranked.slice(0, limit), total: ranked.length })
      return text({
        peaks: all("SELECT id, slug, name, elevation_ft, state, range, lat, lon, kind FROM peaks ORDER BY elevation_ft DESC, name LIMIT ?", limit),
      })
    }
  )

  server.registerTool(
    "list_peak_lists",
    { title: "List peak lists", description: "All peakbagging lists (NH 48, ADK 46, ...) with their slugs.", inputSchema: {}, annotations: ro },
    async () => text(listLists().map(({ sources_json: _s, ...l }) => ({ ...l, is_custom: !!l.is_custom })))
  )

  server.registerTool(
    "list_people",
    { title: "List people", description: "Hikers in the log with hike and peak counts.", inputSchema: {}, annotations: ro },
    async () => text(listPeople())
  )

  server.registerTool(
    "get_progress",
    {
      title: "Peak list progress",
      description:
        "Progress for one person. With `list`, returns every peak on that list with done/credit status; without it, a summary across all lists. Defaults to the caller's own person.",
      inputSchema: { person: z.string().optional().describe("Person id or name"), list: z.string().optional(), mode: modeSchema },
      annotations: ro,
    },
    async ({ person: ref, list, mode }) => {
      const pid = person(ref, user)
      if (typeof pid === "string") return fail(pid)
      if (list) {
        const p = listProgress(list, pid, mode)
        return p ? text(p) : fail(`List not found: ${list}`)
      }
      return text({ personId: pid, mode, lists: allListsProgress(pid, mode).map((r) => ({ ...r, list: { slug: r.list.slug, name: r.list.name } })) })
    }
  )

  server.registerTool(
    "log_hike",
    {
      title: "Log a hike",
      description:
        "Record a hike. Peak and person names are matched automatically (unmatched peaks are kept as text unless strictPeaks is true). Pass externalId to make retries idempotent: the same externalId updates instead of duplicating. Participants default to the caller.",
      inputSchema: hikeInputSchema.shape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        const r = saveHike(args, { userId: user.id, userPersonId: user.person_id, source: "api" })
        return text({ created: r.created, hike: r.hike, peakMatches: r.peakMatches })
      } catch (e) {
        if (e instanceof HikeError) return fail(e.details ? `${e.message}: ${JSON.stringify(e.details)}` : e.message)
        throw e
      }
    }
  )

  return server
}
