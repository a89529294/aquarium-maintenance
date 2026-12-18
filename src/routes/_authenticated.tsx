import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { AppSidebar } from '#/components/app-sidebar.tsx'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '#/components/ui/sidebar.tsx'
import { getSessionUser } from '#/server/auth.ts'
import { getNavData } from '#/server/nav.ts'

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
  loader: () => getNavData(),
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const nav = Route.useLoaderData()
  const { user } = Route.useRouteContext()

  return (
    <SidebarProvider>
      <AppSidebar nav={nav} username={user.username} />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
