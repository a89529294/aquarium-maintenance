import { createServerFn } from '@tanstack/react-start'
import { getDashboard } from '#/lib/dashboard.ts'
import { authMiddleware } from './auth-middleware.ts'

export const getDashboardData = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(() => getDashboard())
