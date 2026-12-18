import { useRouter } from '@tanstack/react-router'

// "Back" that still works on deep links: browser history when there is some,
// else navigate to the parent route (replace — it isn't a page the user saw).
export function useGoBack(fallback: {
  to: string
  params?: Record<string, string>
}) {
  const router = useRouter()
  return () => {
    if (router.history.canGoBack()) router.history.back()
    else
      router.navigate({
        to: fallback.to,
        params: fallback.params,
        replace: true,
      })
  }
}
