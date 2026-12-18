import { createServerFn } from '@tanstack/react-start'
import { getNavTree } from '#/lib/nav.ts'
import { authMiddleware } from './auth-middleware.ts'

export const getNavData = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(() => getNavTree())
