import { cookies } from "next/headers"
import { z } from "zod"
import { SESSION_COOKIE, authMode, createSession, deleteSession, listUsers, sameOrigin, sessionCookieOptions } from "@/lib/auth"
import { error, handle, json, readJson } from "@/lib/api"
import { getPerson } from "@/lib/people"

const schema = z.object({ userId: z.number().int().positive() })

/** "Who's hiking?" sign-in for `users` mode (several users, no passwords). Rejected in every other mode. */
export const POST = handle(async (req) => {
  if (authMode() !== "users") return error("Picking a user is only available in the 'users, no passwords' mode.", 403)
  if (!sameOrigin(req)) return error("Cross-origin request blocked", 403)
  const { userId } = schema.parse(await readJson(req))
  const user = listUsers().find((u) => u.id === userId)
  if (!user) return error("User not found", 404)
  const jar = await cookies()
  const old = jar.get(SESSION_COOKIE)?.value
  if (old) deleteSession(old)
  const { token, expires } = createSession(user.id)
  jar.set(SESSION_COOKIE, token, await sessionCookieOptions(expires))
  return json({ user, person: user.person_id ? getPerson(user.person_id) : null })
})
