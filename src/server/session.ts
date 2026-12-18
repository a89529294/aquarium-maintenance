import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import {
  deleteCookie,
  getCookie,
  setCookie,
} from '@tanstack/react-start/server'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { sessions, users } from '#/db/schema.ts'

const SESSION_COOKIE = '__Host-session'
export const SESSION_DAYS = 30
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000
const RENEW_WITHIN_MS = SESSION_MS / 2

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
} as const

export function setSessionCookie(token: string) {
  setCookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_MS / 1000,
  })
}

export function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE, cookieOptions)
}

export function readSessionToken(): string | null {
  return getCookie(SESSION_COOKIE) ?? null
}

// Password hashing: scrypt, stored as "salt:hash" hex (same format as the seed script)
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  // === would short-circuit at the first differing byte, leaking how many
  // leading bytes match via response timing — timingSafeEqual compares all
  // bytes in constant time so nothing leaks.
  return (
    candidate.length === expected.length && timingSafeEqual(candidate, expected)
  )
}

// Computed once at startup so user-not-found takes the same time as wrong-password
export const DUMMY_PASSWORD_HASH = hashPassword(randomBytes(16).toString('hex'))

export async function createSession(userId: number): Promise<string> {
  const id = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_MS)
  await db.insert(sessions).values({ id, userId, expiresAt })
  return id
}

export async function getValidSession(token: string) {
  const rows = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, token))
    .limit(1)

  const row = rows.at(0)
  if (!row) return null

  const now = Date.now()
  if (row.session.expiresAt.getTime() <= now) {
    await db.delete(sessions).where(eq(sessions.id, token))
    return null
  }

  // Sliding renewal: extend when less than half the lifetime remains
  if (row.session.expiresAt.getTime() - now < RENEW_WITHIN_MS) {
    const expiresAt = new Date(now + SESSION_MS)
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, token))
    setSessionCookie(token)
    row.session.expiresAt = expiresAt
  }

  return {
    session: row.session,
    user: { id: row.user.id, username: row.user.username },
  }
}

export async function deleteSession(id: string) {
  await db.delete(sessions).where(eq(sessions.id, id))
}

export async function deleteSessionsForUser(userId: number) {
  await db.delete(sessions).where(eq(sessions.userId, userId))
}
