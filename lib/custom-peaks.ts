import "server-only"
import { z } from "zod"
import { get, tx } from "./db"
import { HikeError } from "./hikes"
import { invalidatePeakCache } from "./peaks/match"
import { normalizePeakName } from "./peaks/normalize"

/** A mountain (or trail) the built-in lists don't have. Stored in `peaks` with is_custom = 1 so it works everywhere a seeded peak does: hike form, matching, progress, compare, stats, planned hikes, the map. */
export const customPeakSchema = z.object({
  name: z.string().trim().min(1, "Give it a name").max(120),
  kind: z.enum(["peak", "trail"]).default("peak"),
  elevationFt: z.number().int().min(-500).max(30000).nullish(),
  state: z.string().trim().max(40).nullish(),
  range: z.string().trim().max(80).nullish(),
  lat: z.number().min(-90).max(90).nullish(),
  lon: z.number().min(-180).max(180).nullish(),
  notes: z.string().trim().max(2000).nullish(),
})
export type CustomPeakInput = z.input<typeof customPeakSchema>

function slugFor(name: string): string {
  const s = name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50)
  return `custom-${s || "peak"}`
}

export function createCustomPeak(input: unknown) {
  const v = customPeakSchema.parse(input)
  if ((v.lat == null) !== (v.lon == null)) throw new HikeError("Give both latitude and longitude, or neither")
  const alias = normalizePeakName(v.name)
  if (!alias) throw new HikeError("Give it a name")
  const id = tx((d) => {
    const clash = get<{ name: string }>(
      `SELECT p.name FROM peak_aliases a JOIN peaks p ON p.id = a.peak_id WHERE a.alias = ? AND p.state IS ? LIMIT 1`,
      alias,
      v.state || null
    )
    if (clash) throw new HikeError(`"${clash.name}" already exists${v.state ? ` in ${v.state}` : ""}. Pick it from the list instead.`, undefined, 409)
    const base = slugFor(v.name)
    let slug = base
    for (let n = 2; get("SELECT 1 x FROM peaks WHERE slug = ?", slug); n++) slug = `${base}-${n}`
    const pid = Number(
      d
        .prepare("INSERT INTO peaks (slug, name, elevation_ft, state, range, lat, lon, notes, kind, is_custom) VALUES (?,?,?,?,?,?,?,?,?,1)")
        .run(slug, v.name, v.elevationFt ?? null, v.state || null, v.range || null, v.lat ?? null, v.lon ?? null, v.notes || null, v.kind).lastInsertRowid
    )
    d.prepare("INSERT OR IGNORE INTO peak_aliases (peak_id, alias) VALUES (?,?)").run(pid, alias)
    return pid
  })
  invalidatePeakCache()
  return get<Record<string, unknown>>("SELECT id, slug, name, elevation_ft, state, range, lat, lon, kind, is_custom FROM peaks WHERE id = ?", id)!
}
