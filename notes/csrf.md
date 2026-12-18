# CSRF & Cookie Notes

## The attack (how CSRF actually works)

The attack shape:

1. Victim is logged into the app — browser holds the session cookie.
2. Victim visits a malicious page (spam link, compromised ad, phishing email).
3. That page silently makes the browser send a request to our app, e.g. a
   hidden auto-submitting form:

   ```html
   <form action="https://app/_serverFn/deleteTank" method="POST">
     <input name="tankId" value="4" />
   </form>
   <script>
     document.forms[0].submit()
   </script>
   ```

4. **Browsers automatically attach cookies to requests for a domain** —
   the request arrives carrying the victim's real session. The server can't
   distinguish it from a legitimate action.

The attacker never sees the cookie — they _ride_ it. That's why it's called
cross-site request forgery: forged elsewhere, authenticated by the victim's
browser.

## Defense layer 1: `SameSite=Lax` on the session cookie

Set in `src/server/session.ts` → `cookieOptions` → `sameSite: 'lax'`.

`SameSite` controls when the browser attaches the cookie at all:

| Request source                                              | Cookie sent? |
| ----------------------------------------------------------- | ------------ |
| Same-site → our app                                         | yes          |
| Cross-site top-level GET nav (link click, typed URL)        | yes          |
| Cross-site POST / fetch / iframe / img (**the CSRF shape**) | **no**       |

- `Strict` also blocks the link-click case → user lands logged-out on
  external links. Bad UX, that's why we don't use it.
- `Lax` = "generous about real navigations, strict about background
  requests." Blocks exactly the CSRF vector.
- `None` = always send (requires `Secure`) — for legit third-party embeds
  only.

**Lax alone defeats the classic CSRF attack today.**

### Gaps Lax does NOT cover

- **Sibling subdomains**: `evil.example.com` → `app.example.com` is
  _same-site_, so Lax sends the cookie. Subdomain takeover (dangling DNS) is
  a real attack.
- **Old browsers** that ignore `SameSite` (pre-2020). Marginal.
- **Mutating GETs**: Lax sends the cookie on top-level GET navigations, so a
  GET that mutates state is attackable. Rule: never write a GET that mutates.
- **Non-cookie auth** (signed URLs, tokens): SameSite rules don't apply.

## Defense layer 2: CSRF middleware (`src/start.ts`)

```ts
const csrf = createCsrfMiddleware({
  filter: ({ request }) =>
    request.method !== 'GET' && request.method !== 'HEAD',
})
export const startInstance = createStart(() => ({
  requestMiddleware: [csrf],
}))
```

Registered globally — every request hits it before reaching a handler.

### What it checks (per request, in order)

1. `Sec-Fetch-Site` present → must be `same-origin`
2. else `Origin` → must match our origin
3. else `Referer` → must be same-origin
4. none of the above → rejected → `403 Forbidden`

### Why these headers are trustworthy

`Sec-Fetch-Site`, `Origin`, `Referer` are **forbidden headers** — JavaScript
cannot set or override them. The browser stamps the truth about where the
request originated. An attacker's page can't claim `same-origin`; the browser
will send `cross-site`.

(Caveat: non-browser clients like curl CAN set any header — but they hold no
victim cookie, so they're just anonymous requests that auth rejects anyway.)

### Why the `filter` skips GET/HEAD

Plain navigations (typed URL, bookmark) send `Sec-Fetch-Site: none` — the
strict check would 403 normal browsing. Only mutating requests need checking.

### What the middleware adds over Lax

- Catches **sibling-subdomain** POSTs (`same-site` ≠ `same-origin` → 403),
  the main gap Lax leaves.
- Belt-and-suspenders for old browsers and future non-cookie endpoints.
- Does NOT cover mutating GETs (filtered out) — that's a code rule, not a
  middleware fix.

## Other cookie flags in play

| Flag             | Purpose                                                                       |
| ---------------- | ----------------------------------------------------------------------------- |
| `HttpOnly`       | JS can't read the cookie → XSS can't exfiltrate the session                   |
| `Secure`         | HTTPS only — but works on `http://localhost` (trusted origin); NOT on LAN IPs |
| `__Host-` prefix | binds cookie to the exact origin; requires Secure + Path=/, no Domain         |
| `Path=/`         | required by `__Host-`                                                         |
| `Max-Age`        | bounded lifetime; we use 30 days with sliding renewal                         |

## TL;DR

- Session cookie: `__Host-session`, HttpOnly + Secure + SameSite=Lax
  (`src/server/session.ts`) → kills classic CSRF.
- Global `createCsrfMiddleware` on non-GET/HEAD (`src/start.ts`) → covers the
  sibling-subdomain + legacy-browser leftovers.
- All mutations are POST server functions — no mutating GETs.
