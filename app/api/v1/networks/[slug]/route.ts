import { ApiError, json, withAuth } from "@/lib/api"
import { deleteNetwork, getNetwork, loadDefinitions } from "@/lib/networks"

/**
 * Admin: delete a downloaded network (or every downloaded section of a group slug such as `appalachian-trail`).
 * Removes its trails and coverage; hikes and GPS tracks are untouched. It can be downloaded again afterwards.
 */
export const DELETE = withAuth<{ slug: string }>(
  async (_req, { params }) => {
    const group = loadDefinitions().find((g) => g.slug === params.slug)
    const slugs = (group ? group.sections.map((s) => s.slug) : [params.slug]).filter((s) => getNetwork(s)?.fetched_at)
    if (!slugs.length) throw new ApiError("Nothing downloaded to delete", 404)
    const deleted = slugs.map((s) => deleteNetwork(s))
    return json({ deleted })
  },
  { admin: true }
)
