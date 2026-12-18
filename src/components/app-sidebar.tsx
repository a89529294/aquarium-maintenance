import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, useRouter, useRouterState } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import {
  ChevronRight,
  Droplets,
  LayoutDashboard,
  LogOut,
  Moon,
  Rows3,
  Sun,
  Waves,
} from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '#/components/ui/sidebar.tsx'
import { logout } from '#/server/auth.ts'

interface NavData {
  rooms: Array<{ id: number; name: string }>
  tanks: Array<{ id: number; name: string; roomId: number | null }>
}

export function AppSidebar({
  nav,
  username,
}: {
  nav: NavData
  username: string
}) {
  const router = useRouter()
  const logoutFn = useServerFn(logout)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const href = useRouterState({ select: (s) => s.location.href })
  const { setOpenMobile } = useSidebar()
  const [dark, setDark] = useState(false)

  useEffect(
    () => setDark(document.documentElement.classList.contains('dark')),
    [],
  )

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // private mode — ignore
    }
  }

  // Navigating to the current location pushes a duplicate history entry, which
  // makes the next Back look like a no-op — swallow those clicks instead.
  const onSamePage =
    (to: string) =>
    (e: MouseEvent) => {
      if (href === to) e.preventDefault()
    }

  // Auto-close the mobile drawer on navigation
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile])

  const onLogout = async () => {
    await logoutFn()
    router.navigate({ to: '/login', search: { redirect: '/' }, replace: true })
  }

  const unassignedTanks = nav.tanks.filter((t) => t.roomId === null)

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <Link to="/" onClick={onSamePage('/')}>
                <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                  <Waves className="size-4" />
                </div>
                <span className="font-semibold">Aquarium Maintenance</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === '/'}>
                  <Link to="/" onClick={onSamePage('/')}>
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith('/rooms')}
                >
                  <Link to="/rooms" onClick={onSamePage('/rooms')}>
                    <Rows3 />
                    <span>Rooms</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith('/tanks')}
                >
                  <Link to="/tanks" onClick={onSamePage('/tanks')}>
                    <Droplets />
                    <span>Tanks</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Rooms</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.rooms.map((room) => {
                const roomTanks = nav.tanks.filter((t) => t.roomId === room.id)
                return (
                  <Collapsible
                    key={room.id}
                    defaultOpen
                    className="group/collapsible"
                  >
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link
                          to="/rooms/$roomId"
                          params={{ roomId: String(room.id) }}
                          onClick={onSamePage(`/rooms/${room.id}`)}
                        >
                          <span>{room.name}</span>
                        </Link>
                      </SidebarMenuButton>
                      {roomTanks.length > 0 && (
                        <>
                          <CollapsibleTrigger asChild>
                            <SidebarMenuAction className="data-[state=open]:rotate-90">
                              <ChevronRight />
                              <span className="sr-only">Toggle</span>
                            </SidebarMenuAction>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <SidebarMenuSub>
                              {roomTanks.map((tank) => (
                                <SidebarMenuSubItem key={tank.id}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={pathname === `/tanks/${tank.id}`}
                                  >
                                    <Link
                                      to="/tanks/$tankId"
                                      params={{ tankId: String(tank.id) }}
                                      onClick={onSamePage(`/tanks/${tank.id}`)}
                                    >
                                      <span>{tank.name}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </>
                      )}
                    </SidebarMenuItem>
                  </Collapsible>
                )
              })}

              {unassignedTanks.length > 0 && (
                <Collapsible defaultOpen className="group/collapsible">
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton>
                        <span className="text-sidebar-foreground/60">
                          Unassigned
                        </span>
                        <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {unassignedTanks.map((tank) => (
                          <SidebarMenuSubItem key={tank.id}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={pathname === `/tanks/${tank.id}`}
                            >
                              <Link
                                to="/tanks/$tankId"
                                params={{ tankId: String(tank.id) }}
                                onClick={onSamePage(`/tanks/${tank.id}`)}
                              >
                                <span>{tank.name}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center justify-between gap-2 px-2 py-1">
              <span className="truncate text-sm text-sidebar-foreground/70">
                {username}
              </span>
              <div className="flex shrink-0 items-center">
                <SidebarMenuButton
                  className="w-auto"
                  onClick={toggleTheme}
                  tooltip={dark ? 'Light mode' : 'Dark mode'}
                  aria-label="Toggle theme"
                >
                  {dark ? <Sun /> : <Moon />}
                </SidebarMenuButton>
                <SidebarMenuButton
                  className="w-auto"
                  onClick={onLogout}
                  tooltip="Sign out"
                >
                  <LogOut />
                  <span>Sign out</span>
                </SidebarMenuButton>
              </div>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
