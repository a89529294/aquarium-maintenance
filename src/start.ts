import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from '@tanstack/react-start'

// CSRF: reject non-GET/HEAD requests that can't prove same-origin —
// `Sec-Fetch-Site: same-origin`, else a matching `Origin`, else a same-origin `Referer`
// ; requests with none of these headers are rejected.
// GET/HEAD skip the check because plain navigations (typed URL, bookmark)
// send `sec-fetch-site: none` and would be wrongly blocked.
const csrf = createCsrfMiddleware({
  filter: ({ request }) =>
    request.method !== 'GET' && request.method !== 'HEAD',
})

// TEMP: 1s delay on every server function (loaders + mutations) to make
// pending/error states easy to see while testing. Enabled via `npm run
// dev:delay` (DEV_DELAY=1); plain `npm run dev` is unaffected.
const artificialDelay = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    await new Promise((r) => setTimeout(r, 1000))
    return next()
  },
)

export const startInstance = createStart(() => ({
  requestMiddleware: [csrf],
  functionMiddleware: process.env.DEV_DELAY ? [artificialDelay] : [],
}))
