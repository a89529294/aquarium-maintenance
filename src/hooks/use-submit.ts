import { useRef, useState } from 'react'

// createServerFn zod validators throw Error(JSON.stringify(issues)) — pull the
// readable messages back out instead of showing the raw blob.
function formatError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback
  try {
    const parsed = JSON.parse(err.message)
    if (
      Array.isArray(parsed) &&
      parsed.every((i) => typeof i?.message === 'string')
    ) {
      return parsed.map((i) => i.message).join(' · ')
    }
  } catch {
    // not a zod issues blob
  }
  return err.message || fallback
}

export function useSubmit() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Ref, not state: a double-click fires twice before React re-renders, so
  // `pending` would still read false on the second call.
  const inFlight = useRef(false)

  const submit = async (
    action: () => Promise<void>,
    fallback = 'Something went wrong',
  ) => {
    if (inFlight.current) return
    inFlight.current = true
    setError(null)
    setPending(true)
    try {
      await action()
    } catch (err) {
      setError(formatError(err, fallback))
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return { submit, pending, error }
}
