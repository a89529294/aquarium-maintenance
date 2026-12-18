import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useSubmit } from '#/hooks/use-submit.ts'
import { Trash2 } from 'lucide-react'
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

export function DeleteRowButton({
  name,
  description,
  onDelete,
}: {
  name: string
  description: string
  onDelete: () => Promise<unknown>
}) {
  const router = useRouter()
  const { submit, pending, error } = useSubmit()
  const [open, setOpen] = useState(false)

  const handleDelete: React.MouseEventHandler<HTMLButtonElement> = (e) =>
    submit(async () => {
      e.preventDefault()
      await onDelete()
      router.invalidate()
      setOpen(false)
    })

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon-sm"
        className="opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100 focus-visible:opacity-100"
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={`Delete ${name}`}
      >
        <Trash2 />
      </Button>
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={pending}>
            {pending ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
