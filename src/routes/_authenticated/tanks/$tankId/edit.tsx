import {
  createFileRoute,
  notFound,
  useRouter,
} from '@tanstack/react-router'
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
import { getTank, updateTankFn } from '#/server/tanks.ts'

export const Route = createFileRoute('/_authenticated/tanks/$tankId/edit')({
  loader: async ({ params }) => {
    const [tank, rooms] = await Promise.all([
      getTank({ data: Number(params.tankId) }),
      getRooms(),
    ])
    if (!tank) throw notFound()
    return { tank, rooms }
  },
  component: EditTankPage,
})

function EditTankPage() {
  const { tank, rooms } = Route.useLoaderData()
  const router = useRouter()
  const updateTank = useServerFn(updateTankFn)
  const { submit, pending, error } = useSubmit()
  const goBack = useGoBack({
    to: '/tanks/$tankId',
    params: { tankId: String(tank.id) },
  })

  const onSubmit = (input: TankInput) =>
    submit(async () => {
      await updateTank({ data: { ...input, id: tank.id } })
      router.invalidate()
      goBack()
    })

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BackButton fallback={`/tanks/${tank.id}`} />
            <CardTitle className="font-display">
              Edit {tank.name}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <TankForm
            rooms={rooms}
            defaultValues={{
              name: tank.name,
              roomId: tank.roomId,
              lengthCm: tank.lengthCm,
              widthCm: tank.widthCm,
              heightCm: tank.heightCm,
              setupDate: tank.setupDate,
              notes: tank.notes,
            }}
            onSubmit={onSubmit}
            onCancel={goBack}
            pending={pending}
            submitLabel="Save changes"
            error={error}
          />
        </CardContent>
      </Card>
    </div>
  )
}
