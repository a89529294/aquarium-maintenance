import { ArrowLeft } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import { useGoBack } from '#/hooks/use-go-back.ts'

export function BackButton({
  fallback,
  className,
}: {
  fallback: string
  className?: string
}) {
  const goBack = useGoBack({ to: fallback })
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={className}
      onClick={goBack}
      aria-label="Go back"
    >
      <ArrowLeft />
    </Button>
  )
}
