import { cn } from 'cn'
import { createFileRoute, Link, useMatchRoute } from '@tanstack/react-router'
import { Droplets, Filter, FlaskConical, Plus } from 'lucide-react'
import { Badge } from '#/components/ui/badge.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card.tsx'
import { formatDate, formatDateTime, summarizeTest } from '#/lib/format.ts'
import { getDashboardData } from '#/server/dashboard.ts'

export const Route = createFileRoute('/_authenticated/')({
  loader: () => getDashboardData(),
  component: Home,
})

const activityKind = {
  water_change: { label: 'Water change', icon: Droplets },
  filter_clean: { label: 'Filter clean', icon: Filter },
  water_test: { label: 'Water test', icon: FlaskConical },
} as const

function Home() {
  const { rooms, tanks, recentActivity, counts } = Route.useLoaderData()
  const matchRoute = useMatchRoute()
  const isTankPending = (tankId: number) =>
    Boolean(
      matchRoute({
        to: '/tanks/$tankId',
        params: { tankId: String(tankId) },
        pending: true,
      }),
    )

  const groups = [
    ...rooms.map((room) => ({
      id: room.id,
      name: room.name,
      tanks: tanks.filter((t) => t.roomId === room.id),
    })),
    {
      id: null as number | null,
      name: 'Unassigned',
      tanks: tanks.filter((t) => t.roomId === null),
    },
  ].filter((g) => g.tanks.length > 0)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {counts.rooms} rooms · {counts.tanks} tanks · {counts.waterTests}{' '}
            water tests · {counts.maintenanceLogs} maintenance logs
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/rooms/new">
              <Plus /> Room
            </Link>
          </Button>
          <Button asChild>
            <Link to="/tanks/new">
              <Plus /> Tank
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.name}>
              <h2 className="text-lg font-semibold">
                {group.id === null ? (
                  group.name
                ) : (
                  <Link
                    to="/rooms/$roomId"
                    params={{ roomId: String(group.id) }}
                    className="hover:underline"
                  >
                    {group.name}
                  </Link>
                )}
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {group.tanks.map((tank) => {
                  const pending = isTankPending(tank.id)
                  return (
                    <Link
                      key={tank.id}
                      to="/tanks/$tankId"
                      params={{ tankId: String(tank.id) }}
                    >
                      <Card
                        className="h-full transition-colors hover:bg-accent/50"
                        aria-busy={pending}
                      >
                        <CardHeader
                          className={cn('pb-2', pending && 'shimmer')}
                        >
                          <CardTitle className="flex items-baseline justify-between gap-2 text-base">
                            <span className="min-w-0 truncate">
                              {tank.name}
                            </span>
                            <span className="shrink-0 text-sm font-normal text-muted-foreground">
                              {tank.volumeLiters ? `${tank.volumeLiters}L` : ''}
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent
                          className={pending ? 'shimmer' : undefined}
                        >
                          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                            <dt className="text-muted-foreground">
                              Last water change
                            </dt>
                            <dd className="text-right">
                              {formatDate(tank.lastWaterChange?.performedAt)}
                            </dd>
                            <dt className="text-muted-foreground">
                              Last filter clean
                            </dt>
                            <dd className="text-right">
                              {formatDate(tank.lastFilterClean?.performedAt)}
                            </dd>
                            <dt className="text-muted-foreground">
                              Latest test
                            </dt>
                            <dd className="text-right">
                              {tank.latestTest
                                ? `${formatDate(tank.latestTest.testedAt)} — ${summarizeTest(tank.latestTest)}`
                                : '—'}
                            </dd>
                          </dl>
                        </CardContent>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            </section>
          ))}
        </div>

        <aside className="min-w-0">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {recentActivity.map((item, i) => {
                  const kind = activityKind[item.kind]
                  const Icon = kind.icon
                  return (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <Badge variant="secondary">{kind.label}</Badge>
                          <Link
                            to="/tanks/$tankId"
                            params={{ tankId: String(item.tankId) }}
                            className="font-medium hover:underline"
                          >
                            {item.tankName}
                          </Link>
                        </div>
                        <div className="text-muted-foreground">
                          {formatDateTime(item.at)}
                        </div>
                        {item.detail && (
                          <div className="truncate text-muted-foreground">
                            {item.detail}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
                {recentActivity.length === 0 && (
                  <li className="text-sm text-muted-foreground">
                    No activity yet
                  </li>
                )}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
