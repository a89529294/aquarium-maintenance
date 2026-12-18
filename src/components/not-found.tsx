import { Link } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import { Button } from '#/components/ui/button.tsx'

export function ResourceNotFound({
  title,
  to,
  label,
}: {
  title: string
  to: LinkProps['to']
  label: string
}) {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      <Button variant="outline" asChild>
        <Link to={to} replace>
          Back to {label}
        </Link>
      </Button>
    </div>
  )
}
