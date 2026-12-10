import "server-only"
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { dataDir } from "./db"
import { HikeError } from "./hikes"

/**
 * Profile photos: one small square WebP per user at $DATA_DIR/avatars/<userId>.webp (no database column).
 * Uploads are decoded and re-encoded, so EXIF/GPS never reaches disk and only real images are accepted.
 */
export const MAX_AVATAR_BYTES = 8 * 1024 * 1024
export const AVATAR_PX = 256

const root = () => path.join(dataDir(), "avatars")
const fileFor = (userId: number) => path.join(root(), `${Number(userId)}.webp`)

export function avatarPath(userId: number): string | null {
  const f = fileFor(userId)
  return fs.existsSync(f) ? f : null
}

/** URL for an <img>, versioned by modified time so a new photo shows immediately. Null when the user has none. */
export function avatarUrl(userId: number | null | undefined): string | null {
  if (!userId) return null
  try {
    return `/api/v1/users/${userId}/avatar?v=${Math.floor(fs.statSync(fileFor(userId)).mtimeMs)}`
  } catch {
    return null
  }
}

/** Read a request body with a hard size cap. */
export async function readCapped(body: ReadableStream<Uint8Array> | null, limit: number): Promise<Buffer> {
  if (!body) throw new HikeError("Empty body", undefined, 400)
  const chunks: Uint8Array[] = []
  let size = 0
  const reader = body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > limit) {
      await reader.cancel()
      throw new HikeError(`Photo too large (max ${Math.round(limit / 1048576)} MB)`, undefined, 413)
    }
    chunks.push(value)
  }
  if (!size) throw new HikeError("The file is empty", undefined, 400)
  return Buffer.concat(chunks)
}

export async function saveAvatar(userId: number, input: Buffer): Promise<void> {
  let out: Buffer
  try {
    const meta = await sharp(input).metadata()
    if (!meta.format || !["jpeg", "png", "webp", "gif", "heif"].includes(meta.format)) throw new Error("format")
    // Auto-orient, crop to a centred square, drop all metadata (sharp strips it unless asked to keep it).
    out = await sharp(input).rotate().resize(AVATAR_PX, AVATAR_PX, { fit: "cover" }).webp({ quality: 85 }).toBuffer()
  } catch {
    throw new HikeError("Use a JPEG, PNG, WebP or GIF photo (HEIC isn't supported for profile photos)", undefined, 415)
  }
  fs.mkdirSync(root(), { recursive: true })
  const tmp = `${fileFor(userId)}.${process.pid}.tmp`
  fs.writeFileSync(tmp, out)
  fs.renameSync(tmp, fileFor(userId))
}

export function deleteAvatar(userId: number): boolean {
  const f = fileFor(userId)
  if (!fs.existsSync(f)) return false
  fs.rmSync(f, { force: true })
  return true
}
