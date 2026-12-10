import fs from "node:fs"
import { ApiError, intParam, json, withAuth } from "@/lib/api"
import { avatarPath, avatarUrl, deleteAvatar, MAX_AVATAR_BYTES, readCapped, saveAvatar } from "@/lib/avatars"
import { get } from "@/lib/db"

type P = { id: string }

function target(id: number) {
  if (!get("SELECT 1 FROM users WHERE id = ?", id)) throw new ApiError("User not found", 404)
}
/** You can change your own photo; admins can change anyone's. */
function canEdit(user: { id: number; is_admin: number }, id: number) {
  if (id !== user.id && !user.is_admin) throw new ApiError("You can only change your own photo", 403)
}

export const GET = withAuth<P>(async (_req, { params }) => {
  const f = avatarPath(intParam(params.id))
  if (!f) throw new ApiError("No profile photo", 404)
  return new Response(fs.readFileSync(f), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  })
})

/** Set the profile photo. Send a raw image body (Content-Type = the image's type) or multipart with a `file` part. Max 8 MB. */
export const PUT = withAuth<P>(async (req, { user, params }) => {
  const id = intParam(params.id)
  canEdit(user, id)
  target(id)
  let data: Buffer
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const f = (await req.formData().catch(() => null))?.get("file")
    if (!(f instanceof File)) throw new ApiError("Send a `file` part", 400)
    if (f.size > MAX_AVATAR_BYTES) throw new ApiError(`Photo too large (max ${MAX_AVATAR_BYTES / 1048576} MB)`, 413)
    data = Buffer.from(await f.arrayBuffer())
  } else {
    data = await readCapped(req.body, MAX_AVATAR_BYTES)
  }
  await saveAvatar(id, data)
  return json({ avatarUrl: avatarUrl(id) })
})

export const DELETE = withAuth<P>(async (_req, { user, params }) => {
  const id = intParam(params.id)
  canEdit(user, id)
  target(id)
  deleteAvatar(id)
  return json({ ok: true })
})
