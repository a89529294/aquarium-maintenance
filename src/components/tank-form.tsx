import { useState } from 'react'
import { Button } from '#/components/ui/button.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import type { TankInput } from '#/lib/tanks-schema.ts'
import { tankVolumeLiters } from '#/lib/units.ts'

interface TankFormProps {
  rooms: Array<{ id: number; name: string }>
  defaultValues?: TankInput
  onSubmit: (input: TankInput) => Promise<void>
  onCancel?: () => void
  pending: boolean
  submitLabel: string
  error?: string | null
}

const UNASSIGNED = 'unassigned'

export function TankForm({
  rooms,
  defaultValues,
  onSubmit,
  onCancel,
  pending,
  submitLabel,
  error,
}: TankFormProps) {
  const [roomId, setRoomId] = useState<string>(
    defaultValues?.roomId === null || defaultValues?.roomId === undefined
      ? UNASSIGNED
      : String(defaultValues.roomId),
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [dims, setDims] = useState({
    lengthCm: defaultValues?.lengthCm ?? null,
    widthCm: defaultValues?.widthCm ?? null,
    heightCm: defaultValues?.heightCm ?? null,
  })
  const volumeLiters = tankVolumeLiters(dims)

  const readDim = (form: FormData, key: string) => {
    const value = form.get(key)
    return value ? Number(value) : null
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setFormError(null)
    try {
      await onSubmit({
        name: String(form.get('name') ?? '').trim(),
        roomId: roomId === UNASSIGNED ? null : Number(roomId),
        lengthCm: readDim(form, 'lengthCm'),
        widthCm: readDim(form, 'widthCm'),
        heightCm: readDim(form, 'heightCm'),
        setupDate: String(form.get('setupDate') ?? '') || null,
        notes: String(form.get('notes') ?? '').trim() || null,
      })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultValues?.name}
          required
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="room">Room</Label>
        <Select value={roomId} onValueChange={setRoomId}>
          <SelectTrigger id="room" className="w-full">
            <SelectValue placeholder="Unassigned" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
            {rooms.map((room) => (
              <SelectItem key={room.id} value={String(room.id)}>
                {room.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Dimensions (cm)</Label>
        <div className="grid grid-cols-3 gap-3">
          <Input
            name="lengthCm"
            type="number"
            min={1}
            placeholder="Length"
            aria-label="Length in centimeters"
            defaultValue={defaultValues?.lengthCm ?? ''}
            onInput={(e) =>
              setDims((d) => ({
                ...d,
                lengthCm: e.currentTarget.value
                  ? Number(e.currentTarget.value)
                  : null,
              }))
            }
          />
          <Input
            name="widthCm"
            type="number"
            min={1}
            placeholder="Width"
            aria-label="Width in centimeters"
            defaultValue={defaultValues?.widthCm ?? ''}
            onInput={(e) =>
              setDims((d) => ({
                ...d,
                widthCm: e.currentTarget.value
                  ? Number(e.currentTarget.value)
                  : null,
              }))
            }
          />
          <Input
            name="heightCm"
            type="number"
            min={1}
            placeholder="Height"
            aria-label="Height in centimeters"
            defaultValue={defaultValues?.heightCm ?? ''}
            onInput={(e) =>
              setDims((d) => ({
                ...d,
                heightCm: e.currentTarget.value
                  ? Number(e.currentTarget.value)
                  : null,
              }))
            }
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {volumeLiters !== null
            ? `≈ ${volumeLiters} liters`
            : 'Volume is derived once all three dimensions are set'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="setupDate">Setup date</Label>
        <Input
          id="setupDate"
          name="setupDate"
          type="date"
          defaultValue={defaultValues?.setupDate ?? ''}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={defaultValues?.notes ?? ''}
        />
      </div>

      {(error ?? formError) && (
        <p className="text-sm text-destructive">{error ?? formError}</p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
