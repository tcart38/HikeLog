import { json, publicList, readJson, withAuth } from "@/lib/api"
import { createCustomList } from "@/lib/custom-lists"
import { setPref } from "@/lib/prefs"
import { listLists } from "@/lib/progress"

export const GET = withAuth(async () => json({ lists: listLists().map(publicList) }))

/** Create a custom list: `{name, peakIds, description?, region?}`. It shows up for the creator right away. */
export const POST = withAuth(async (req, { user }) => {
  const list = createCustomList(await readJson(req), user.id)
  setPref(user.id, `list:${list.slug}`, "show")
  return json({ list: publicList(list) }, 201)
})
