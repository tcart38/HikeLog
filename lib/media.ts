import "server-only"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { Readable, Transform } from "node:stream"
import { pipeline } from "node:stream/promises"
import sharp from "sharp"
import { all, get, run } from "./db"
import { dataDir } from "./db"
import { HikeError } from "./hikes"

export type MediaRow = {
  id: number
  hike_id: number
  kind: "image" | "video"
  file: string
  original_name: string | null
  mime: string
  size: number
  caption: string | null
  created_by: number | null
  created_at: string
}

/** Photos and videos only. SVG is excluded on purpose (it can carry script). */
const TYPES: Record<string, { mime: string; kind: "image" | "video" }> = {
  ".jpg": { mime: "image/jpeg", kind: "image" },
  ".jpeg": { mime: "image/jpeg", kind: "image" },
  ".png": { mime: "image/png", kind: "image" },
  ".webp": { mime: "image/webp", kind: "image" },
  ".gif": { mime: "image/gif", kind: "image" },
  ".avif": { mime: "image/avif", kind: "image" },
  ".heic": { mime: "image/heic", kind: "image" },
  ".heif": { mime: "image/heif", kind: "image" },
  ".mp4": { mime: "video/mp4", kind: "video" },
  ".m4v": { mime: "video/mp4", kind: "video" },
  ".mov": { mime: "video/quicktime", kind: "video" },
  ".webm": { mime: "video/webm", kind: "video" },
}
const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif",
  "image/heic": ".heic", "image/heif": ".heif", "video/mp4": ".mp4", "video/quicktime": ".mov", "video/webm": ".webm",
}

export const MAX_IMAGE_BYTES = 60 * 1024 * 1024
export const MAX_VIDEO_BYTES = 1024 * 1024 * 1024

export const mediaRoot = () => path.join(dataDir(), "media")
/** Small cached previews, generated on first request. Safe to delete: they are rebuilt on demand. */
const thumbDir = () => path.join(mediaRoot(), "thumbs")
export const THUMB_PX = 480

/** Photos are re-encoded on upload to drop EXIF (GPS position, camera, timestamps). Set PHOTO_KEEP_METADATA=true to store originals untouched. */
const keepMetadata = () => process.env.PHOTO_KEEP_METADATA === "true"

/** Work out the type from the file name, falling back to the declared content type. */
export function classify(name: string, declared: string | null): { ext: string; mime: string; kind: "image" | "video" } {
  const ext = path.extname(name).toLowerCase()
  const byExt = TYPES[ext]
  if (byExt) return { ext, ...byExt }
  const mime = (declared ?? "").split(";")[0].trim().toLowerCase()
  if (MIME_EXT[mime]) return { ext: MIME_EXT[mime], mime, kind: mime.startsWith("video/") ? "video" : "image" }
  throw new HikeError("Only photos (JPEG, PNG, WebP, HEIC, GIF, AVIF) and videos (MP4, MOV, WebM) can be uploaded", undefined, 415)
}

export function listMedia(hikeId: number): MediaRow[] {
  return all<MediaRow>("SELECT * FROM hike_media WHERE hike_id = ? ORDER BY created_at, id", hikeId).map((r) => ({ ...r }))
}
export function getMedia(id: number): MediaRow | undefined {
  return get<MediaRow>("SELECT * FROM hike_media WHERE id = ?", id)
}

/** Stream an upload to disk (never held in memory) and record it. Rejects anything over the size cap. */
export async function saveMedia(
  hikeId: number,
  userId: number | null,
  source: ReadableStream<Uint8Array>,
  originalName: string,
  declaredType: string | null
): Promise<MediaRow> {
  const t = classify(originalName, declaredType)
  const limit = t.kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
  const rel = path.join(String(hikeId), `${crypto.randomUUID()}${t.ext}`)
  const abs = path.join(mediaRoot(), rel)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  let size = 0
  const cap = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      size += chunk.length
      if (size > limit) cb(new HikeError(`File too large (max ${Math.round(limit / 1048576)} MB for ${t.kind === "video" ? "videos" : "photos"})`, undefined, 413))
      else cb(null, chunk)
    },
  })
  try {
    await pipeline(Readable.fromWeb(source as never), cap, fs.createWriteStream(abs))
  } catch (e) {
    fs.rmSync(abs, { force: true })
    if (e instanceof HikeError) throw e
    throw new HikeError("Upload was interrupted. Try again.", undefined, 400)
  }
  if (size === 0) {
    fs.rmSync(abs, { force: true })
    throw new HikeError("The file is empty", undefined, 400)
  }
  if (t.kind === "image") {
    try {
      size = await sanitizeImage(abs, t.mime, size)
    } catch (e) {
      fs.rmSync(abs, { force: true })
      throw e
    }
  }
  const id = Number(
    run(
      "INSERT INTO hike_media (hike_id, kind, file, original_name, mime, size, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      hikeId, t.kind, rel.split(path.sep).join("/"), originalName.slice(0, 200), t.mime, size, userId
    ).lastInsertRowid
  )
  return getMedia(id)!
}

/**
 * Checks the bytes really are an image of the claimed type and, unless PHOTO_KEEP_METADATA=true, strips metadata
 * (EXIF/GPS/XMP) by re-encoding with the orientation applied and the colour profile kept. Returns the final size.
 * GIF and HEIC/HEIF are stored as uploaded: GIFs carry no location data and the bundled decoder can't read HEIC.
 */
async function sanitizeImage(abs: string, mime: string, size: number): Promise<number> {
  if (mime === "image/heic" || mime === "image/heif") {
    const head = Buffer.alloc(12)
    const fd = fs.openSync(abs, "r")
    try {
      fs.readSync(fd, head, 0, 12, 0)
    } finally {
      fs.closeSync(fd)
    }
    if (head.subarray(4, 8).toString("latin1") !== "ftyp") throw new HikeError("That file isn't a valid HEIC image", undefined, 415)
    return size
  }
  const bad = () => new HikeError("That file isn't a valid image", undefined, 415)
  const src = () => sharp(abs, { animated: mime === "image/webp" })
  let format: string | undefined
  try {
    format = (await src().metadata()).format
  } catch {
    throw bad()
  }
  const expected: Record<string, string> = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "heif" }
  if (format !== expected[mime]) throw bad()
  if (mime === "image/gif" || keepMetadata()) return size
  const tmp = `${abs}.tmp`
  try {
    let img = src().rotate().keepIccProfile()
    if (mime === "image/jpeg") img = img.jpeg({ quality: 92 })
    else if (mime === "image/png") img = img.png()
    else if (mime === "image/webp") img = img.webp({ quality: 92 })
    else img = img.avif({ quality: 80 })
    const info = await img.toFile(tmp)
    fs.renameSync(tmp, abs)
    return info.size
  } catch {
    fs.rmSync(tmp, { force: true })
    throw bad()
  }
}

/** Path of the cached thumbnail, creating it if needed. Null when there is none (videos, HEIC, unreadable files). */
export async function thumbFor(m: MediaRow): Promise<string | null> {
  if (m.kind !== "image" || m.mime === "image/heic" || m.mime === "image/heif") return null
  const out = path.join(thumbDir(), `${m.id}.webp`)
  if (fs.existsSync(out)) return out
  try {
    fs.mkdirSync(thumbDir(), { recursive: true })
    const tmp = `${out}.${process.pid}.tmp`
    await sharp(mediaPath(m)).rotate().resize(THUMB_PX, THUMB_PX, { fit: "cover" }).webp({ quality: 78 }).toFile(tmp)
    fs.renameSync(tmp, out)
    return out
  } catch {
    return null
  }
}

export function mediaPath(m: Pick<MediaRow, "file">): string {
  const abs = path.resolve(mediaRoot(), m.file)
  if (!abs.startsWith(path.resolve(mediaRoot()) + path.sep)) throw new HikeError("Bad media path", undefined, 400)
  return abs
}

export function deleteMedia(id: number): boolean {
  const m = getMedia(id)
  if (!m) return false
  run("DELETE FROM hike_media WHERE id = ?", id)
  fs.rmSync(mediaPath(m), { force: true })
  fs.rmSync(path.join(thumbDir(), `${id}.webp`), { force: true })
  return true
}

/** Remove a hike's files from disk. Call before deleting the hike row (the rows cascade). */
export function purgeHikeMedia(hikeId: number) {
  for (const m of listMedia(hikeId)) {
    fs.rmSync(mediaPath(m), { force: true })
    fs.rmSync(path.join(thumbDir(), `${m.id}.webp`), { force: true })
  }
  fs.rmSync(path.join(mediaRoot(), String(hikeId)), { recursive: true, force: true })
}

export function publicMedia(m: MediaRow) {
  return { id: m.id, hikeId: m.hike_id, kind: m.kind, name: m.original_name, mime: m.mime, size: m.size, caption: m.caption, createdAt: m.created_at, url: `/api/v1/media/${m.id}`, thumbUrl: m.kind === "image" && !/hei[cf]$/.test(m.mime) ? `/api/v1/media/${m.id}?size=thumb` : null }
}

