import "server-only"
import { z } from "zod"
import { all, get, tx } from "./db"
import { HikeError } from "./hikes"
import { getList, type ListRow } from "./progress"

/** Custom lists live in the same `lists` / `list_peaks` tables as the built-in ones (is_custom = 1), so progress, compare, planned hikes and stats all work on them unchanged. Built-in lists are never touched here. */
export const customListSchema = z.object({
  name: z.string().trim().min(1, "Give the list a name").max(120),
  description: z.string().trim().max(2000).nullish(),
  /** Groups the list on the Lists page. Blank = "Custom". */
  region: z.string().trim().max(80).nullish(),
  /** Peak ids in list order. */
  peakIds: z.array(z.number().int()).min(1, "Pick at least one peak").max(500),
})
export type CustomListInput = z.input<typeof customListSchema>

const PREFIX = "custom-"

function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
  return PREFIX + (s || "list")
}

function uniqueSlug(name: string): string {
  const base = slugify(name)
  let slug = base
  for (let n = 2; get("SELECT 1 x FROM lists WHERE slug = ?", slug); n++) slug = `${base}-${n}`
  return slug
}

function requireCustom(slug: string): ListRow {
  const list = getList(slug)
  if (!list) throw new HikeError("List not found", undefined, 404)
  if (!list.is_custom) throw new HikeError("Built-in lists can't be changed", undefined, 403)
  return list
}

function checkPeaks(peakIds: number[]): number[] {
  const unique = [...new Set(peakIds)]
  const found = all<{ id: number }>(`SELECT id FROM peaks WHERE id IN (${unique.map(() => "?").join(",")})`, ...unique)
  if (found.length !== unique.length) throw new HikeError("One or more peaks don't exist", undefined, 404)
  return unique
}

function nameClash(name: string, exceptId?: number) {
  if (get("SELECT 1 x FROM lists WHERE name = ? COLLATE NOCASE AND id IS NOT ?", name, exceptId ?? null))
    throw new HikeError(`A list named "${name}" already exists`, undefined, 409)
}

export function createCustomList(input: unknown, userId: number): ListRow {
  const v = customListSchema.parse(input)
  const peakIds = checkPeaks(v.peakIds)
  const slug = tx((d) => {
    nameClash(v.name)
    const slug = uniqueSlug(v.name)
    const id = Number(
      d
        .prepare("INSERT INTO lists (slug, name, region, description, is_custom, created_by) VALUES (?,?,?,?,1,?)")
        .run(slug, v.name, v.region || "Custom", v.description || null, userId).lastInsertRowid
    )
    const ins = d.prepare("INSERT INTO list_peaks (list_id, peak_id, rank) VALUES (?,?,?)")
    peakIds.forEach((pid, i) => ins.run(id, pid, i + 1))
    return slug
  })
  return getList(slug)!
}

export function updateCustomList(slug: string, input: unknown): ListRow {
  const cur = requireCustom(slug)
  const v = customListSchema.parse(input)
  const peakIds = checkPeaks(v.peakIds)
  tx((d) => {
    nameClash(v.name, cur.id)
    d.prepare("UPDATE lists SET name = ?, region = ?, description = ? WHERE id = ?").run(v.name, v.region || "Custom", v.description || null, cur.id)
    d.prepare("DELETE FROM list_peaks WHERE list_id = ?").run(cur.id)
    const ins = d.prepare("INSERT INTO list_peaks (list_id, peak_id, rank) VALUES (?,?,?)")
    peakIds.forEach((pid, i) => ins.run(cur.id, pid, i + 1))
  })
  return getList(slug)!
}

export function deleteCustomList(slug: string): void {
  const cur = requireCustom(slug)
  // list_peaks cascade. Hikes and peaks are untouched, so deleting a list never loses logged ascents.
  tx((d) => {
    d.prepare("DELETE FROM lists WHERE id = ?").run(cur.id)
    d.prepare("DELETE FROM user_prefs WHERE key IN (?, ?)").run(`list:${slug}`, `views:${slug}`)
  })
}
