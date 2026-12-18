import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { BackButton } from '#/components/back-button.tsx'
import { TankForm } from '#/components/tank-form.tsx'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card.tsx'
import { useGoBack } from '#/hooks/use-go-back.ts'
import { useSubmit } from '#/hooks/use-submit.ts'
import type { TankInput } from '#/lib/tanks.ts'
import { getRooms } from '#/server/rooms.ts'
import { createTankFn } from '#/server/tanks.ts'

export const Route = createFileRoute('/_authenticated/tanks/new')({
  validateSearch: (search: Record<string, unknown>): { room?: number } => {
    const room = Number(search.room)
    return Number.isInteger(room) && room > 0 ? { room } : {}
  },
  loader: () => getRooms(),
  component: NewTankPage,
})

function NewTankPage() {
  const rooms = Route.useLoaderData()
  const { room } = Route.useSearch()
  const router = useRouter()
  const createTank = useServerFn(createTankFn)
  const { submit, pending, error } = useSubmit()
  const goBack = useGoBack({ to: '/tanks' })

  const onSubmit = (input: TankInput) =>
    submit(async () => {
      const tank = await createTank({ data: input })
      router.navigate({
        to: '/tanks/$tankId',
        params: { tankId: String(tank.id) },
        replace: true,
      })
    })

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BackButton fallback="/tanks" />
            <CardTitle className="font-display">New tank</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <TankForm
            rooms={rooms}
            defaultValues={{
              name: '',
              roomId: room ?? null,
              lengthCm: null,
              widthCm: null,
              heightCm: null,
              setupDate: null,
              notes: null,
            }}
            onSubmit={onSubmit}
            onCancel={goBack}
            pending={pending}
            submitLabel="Create tank"
            error={error}
          />
        </CardContent>
      </Card>
    </div>
  )
}
