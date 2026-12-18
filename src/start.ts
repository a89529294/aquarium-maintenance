import { createCsrfMiddleware, createStart } from '@tanstack/react-start'

// CSRF: reject non-GET/HEAD requests that can't prove same-origin —
// `Sec-Fetch-Site: same-origin`, else a matching `Origin`, else a same-origin `Referer`
// ; requests with none of these headers are rejected.
// GET/HEAD skip the check because plain navigations (typed URL, bookmark)
// send `sec-fetch-site: none` and would be wrongly blocked.
const csrf = createCsrfMiddleware({
  filter: ({ request }) =>
    request.method !== 'GET' && request.method !== 'HEAD',
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrf],
}))
