import { useState } from 'react'
import { cn } from 'cn'
import {
  createFileRoute,
  Link,
  notFound,
  useMatchRoute,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { BackButton } from '#/components/back-button.tsx'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { useGoBack } from '#/hooks/use-go-back.ts'
import { useSubmit } from '#/hooks/use-submit.ts'
import { formatDate } from '#/lib/format.ts'
import { deleteRoomFn, getRoom, updateRoomFn } from '#/server/rooms.ts'

export const Route = createFileRoute('/_authenticated/rooms/$roomId')({
  loader: async ({ params }) => {
    const room = await getRoom({ data: Number(params.roomId) })
    if (!room) throw notFound()
    return room
  },
  component: RoomDetailPage,
})

function RoomDetailPage() {
  const room = Route.useLoaderData()
  const router = useRouter()
  const updateRoom = useServerFn(updateRoomFn)
  const deleteRoom = useServerFn(deleteRoomFn)
  const { submit: submitRename, pending: saving, error } = useSubmit()
  const {
    submit: submitDelete,
    pending: deleting,
    error: deleteError,
  } = useSubmit()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const goBack = useGoBack({ to: '/rooms' })
  const matchRoute = useMatchRoute()
  const isTankPending = (tankId: number) =>
    Boolean(
      matchRoute({
        to: '/tanks/$tankId',
        params: { tankId: String(tankId) },
        pending: true,
      }),
    )

  const onRename = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    submitRename(async () => {
      await updateRoom({
        data: { id: room.id, name: String(form.get('name') ?? '') },
      })
      router.invalidate()
      toast.success('Room renamed')
    }, 'Failed to rename room')
  }

  const onDelete: React.MouseEventHandler<HTMLButtonElement> = (e) =>
    submitDelete(async () => {
      e.preventDefault()
      await deleteRoom({ data: room.id })
      setDeleteOpen(false)
      router.invalidate()
      goBack()
    })

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BackButton fallback="/rooms" />
          <h1 className="font-display text-2xl font-bold">{room.name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/tanks/new" search={{ room: room.id }}>
              <Plus /> Add tank
            </Link>
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Rename</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onRename} className="flex items-end gap-2">
            <div className="grow space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={room.name} required />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </form>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      <section>
        <h2 className="text-lg font-semibold">Tanks</h2>
        {room.tanks.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No tanks in this room yet.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {room.tanks.map((tank) => {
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
                    <CardHeader className={cn('pb-2', pending && 'shimmer')}>
                      <CardTitle className="flex items-baseline justify-between text-base">
                        {tank.name}
                        {tank.volumeLiters !== null && (
                          <span className="text-sm font-normal text-muted-foreground">
                            {tank.volumeLiters}L
                          </span>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className={pending ? 'shimmer' : undefined}>
                      {tank.setupDate && (
                        <p className="text-sm text-muted-foreground">
                          Set up {formatDate(tank.setupDate)}
                        </p>
                      )}
                      {tank.notes && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {tank.notes}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {room.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its {room.tanks.length} tank
              {room.tanks.length === 1 ? '' : 's'} will be kept and moved to
              Unassigned.
            </AlertDialogDescription>
            {deleteError && (
              <p className="text-sm text-destructive">{deleteError}</p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete room'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
