import { createMiddleware } from '@tanstack/react-start'
import { getValidSession, readSessionToken } from './session.ts'

export const authMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const token = readSessionToken()
    const result = token ? await getValidSession(token) : null
    if (!result) throw new Error('Unauthorized')
    return next({ context: result })
  },
)
