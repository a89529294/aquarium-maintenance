import { createFileRoute, getRouteApi, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '#/components/ui/button.tsx'
import { logout } from '#/server/auth.ts'
import { getDashboardData } from '#/server/dashboard.ts'

export const Route = createFileRoute('/_authenticated/')({
  loader: () => getDashboardData(),
  component: Home,
})

const authedRoute = getRouteApi('/_authenticated')

const formatDate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString() : '—'

function Home() {
  const { rooms, tanks, counts } = Route.useLoaderData()
  const { user } = authedRoute.useRouteContext()
  const router = useRouter()
  const logoutFn = useServerFn(logout)

  const onLogout = async () => {
    await logoutFn()
    router.navigate({ to: '/login', search: { redirect: '/' } })
  }

  const groups = [
    ...rooms.map((room) => ({
      name: room.name,
      tanks: tanks.filter((t) => t.roomId === room.id),
    })),
    {
      name: 'Unassigned',
      tanks: tanks.filter((t) => t.roomId === null),
    },
  ].filter((g) => g.tanks.length > 0)

  return (
    <div className="mx-auto max-w-3xl p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Aquarium Maintenance</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Signed in as {user.username}
          </span>
          <Button variant="outline" size="sm" onClick={onLogout}>
            Sign out
          </Button>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {counts.rooms} rooms · {counts.tanks} tanks · {counts.waterTests} water
        tests · {counts.maintenanceLogs} maintenance logs
      </p>

      {groups.map((group) => (
        <section key={group.name} className="mt-8">
          <h2 className="text-xl font-semibold">{group.name}</h2>
          <div className="mt-3 space-y-3">
            {group.tanks.map((tank) => (
              <div key={tank.id} className="rounded-lg border p-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-medium">{tank.name}</h3>
                  <span className="text-sm text-muted-foreground">
                    {tank.volumeLiters}L
                  </span>
                </div>
                {tank.notes && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {tank.notes}
                  </p>
                )}
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">Last water change</dt>
                  <dd>{formatDate(tank.lastWaterChange?.performedAt)}</dd>
                  <dt className="text-muted-foreground">Last filter clean</dt>
                  <dd>{formatDate(tank.lastFilterClean?.performedAt)}</dd>
                  <dt className="text-muted-foreground">Latest test</dt>
                  <dd>
                    {tank.latestTest
                      ? `${formatDate(tank.latestTest.testedAt)} — ${
                          [
                            tank.latestTest.ph && `pH ${tank.latestTest.ph}`,
                            tank.latestTest.nitratePpm &&
                              `NO₃ ${tank.latestTest.nitratePpm}ppm`,
                            tank.latestTest.temperatureC &&
                              `${tank.latestTest.temperatureC}°C`,
                          ]
                            .filter(Boolean)
                            .join(', ') || 'no values'
                        }`
                      : '—'}
                  </dd>
                </dl>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
