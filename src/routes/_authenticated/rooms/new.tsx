import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { BackButton } from '#/components/back-button.tsx'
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
import { createRoomFn } from '#/server/rooms.ts'

export const Route = createFileRoute('/_authenticated/rooms/new')({
  component: NewRoomPage,
})

function NewRoomPage() {
  const router = useRouter()
  const createRoom = useServerFn(createRoomFn)
  const { submit, pending, error } = useSubmit()
  const goBack = useGoBack({ to: '/rooms' })

  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    submit(async () => {
      const room = await createRoom({
        data: { name: String(form.get('name') ?? '') },
      })
      router.navigate({
        to: '/rooms/$roomId',
        params: { roomId: String(room.id) },
        replace: true,
      })
    }, 'Failed to create room')
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BackButton fallback="/rooms" />
            <CardTitle className="font-display">New room</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g. Living Room"
                required
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? 'Creating…' : 'Create room'}
              </Button>
              <Button type="button" variant="outline" onClick={goBack}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
