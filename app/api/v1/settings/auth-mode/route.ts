import { z } from "zod"
import {
  AUTH_MODES,
  AuthModeError,
  authMode,
  authModeLocked,
  noAuthUser,
  savedAuthMode,
  setAuthMode,
  setNoAuthUser,
} from "@/lib/auth"
import { ApiError, json, readJson, withAuth } from "@/lib/api"

const schema = z.object({ mode: z.enum(AUTH_MODES).optional(), noAuthUserId: z.number().int().positive().optional() })

function state() {
  return { mode: authMode(), savedMode: savedAuthMode(), locked: authModeLocked(), noAuthUserId: noAuthUser()?.id ?? null }
}

export const GET = withAuth(async () => json(state()), { admin: true })

export const PUT = withAuth(
  async (req, { user }) => {
    const b = schema.parse(await readJson(req))
    try {
      if (b.mode) setAuthMode(b.mode, user)
      if (b.noAuthUserId) setNoAuthUser(b.noAuthUserId)
    } catch (e) {
      if (e instanceof AuthModeError) throw new ApiError(e.message, e.status)
      throw e
    }
    return json(state())
  },
  { admin: true }
)
