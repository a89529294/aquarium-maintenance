import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { getSessionUser } from '#/server/auth.ts'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const user = await getSessionUser()
    if (!user) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
      })
    }
    return { user }
  },
  component: () => <Outlet />,
})
