import { publicList, ApiError, json, readJson, withAuth } from "@/lib/api"
import { deleteCustomList, updateCustomList } from "@/lib/custom-lists"
import { getList, listPeaks } from "@/lib/progress"

type P = { slug: string }

export const GET = withAuth<P>(async (_req, { params }) => {
  const list = getList(params.slug)
  if (!list) throw new ApiError("List not found", 404)
  return json({ list: publicList(list), peaks: listPeaks(list.id) })
})

/** Edit a custom list (name, description, region, peakIds). Fields you omit keep their value. Built-in lists return 403. */
export const PATCH = withAuth<P>(async (req, { params }) => {
  const cur = getList(params.slug)
  if (!cur) throw new ApiError("List not found", 404)
  const body = await readJson(req)
  const merged = { name: cur.name, description: cur.description, region: cur.region, peakIds: listPeaks(cur.id).map((p) => p.id), ...body }
  const list = updateCustomList(params.slug, merged)
  return json({ list: publicList(list), peaks: listPeaks(list.id) })
})

/** Delete a custom list. Logged hikes and peaks are kept. Built-in lists return 403. */
export const DELETE = withAuth<P>(async (_req, { params }) => {
  deleteCustomList(params.slug)
  return json({ ok: true })
})
