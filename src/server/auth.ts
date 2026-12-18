import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '#/db/index.ts'
import { users } from '#/db/schema.ts'
import { authMiddleware } from './auth-middleware.ts'
import { rateLimit } from './rate-limit.ts'
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  deleteSessionsForUser,
  DUMMY_PASSWORD_HASH,
  getValidSession,
  readSessionToken,
  setSessionCookie,
  verifyPassword,
} from './session.ts'

export const getSessionUser = createServerFn({ method: 'GET' }).handler(
  async () => {
    const token = readSessionToken()
    if (!token) return null
    const result = await getValidSession(token)
    return result ? result.user : null
  },
)

export const login = createServerFn({ method: 'POST' })
  .validator(z.object({ username: z.string(), password: z.string() }))
  .handler(async ({ data }) => {
    if (!rateLimit('login', 5, 60_000)) {
      throw new Error('Too many attempts, try again in a minute')
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.username, data.username))
      .limit(1)
    const user = rows.at(0)

    // Always verify — even when the user doesn't exist — so both failure
    // branches take the same time and return the same message.
    const passwordMatches = verifyPassword(
      data.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    )
    if (!user || !passwordMatches) {
      throw new Error('Invalid username or password')
    }

    // Rotate: destroy any existing sessions, then issue a fresh one.
    await deleteSessionsForUser(user.id)
    const token = await createSession(user.id)
    setSessionCookie(token)
    return { ok: true }
  })

export const logout = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await deleteSession(context.session.id)
    clearSessionCookie()
    return { ok: true }
  })
