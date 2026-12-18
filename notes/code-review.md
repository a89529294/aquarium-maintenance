# Codebase Review — Findings

Full-tree review of the app as it stands. `tsc --noEmit`, `eslint`, and `vite build` are all clean — everything below is manual review.

Severity buckets: **bug** (wrong behavior now), **improvement** (correct but better way), **nitpick** (cosmetic/consistency).

Status: ⬜ open · ✅ fixed · ⏭️ skipped/won't fix

---

## Bugs

### ✅ 1. `AlertDialogAction` closes the dialog before pending/error states show

> Fixed by user — `e.preventDefault()` inside the submit callback in all three dialogs.

**Files:** `src/components/delete-row-button.tsx:59`, `src/routes/_authenticated/rooms/$roomId.tsx:171`, `src/routes/_authenticated/tanks/$tankId/index.tsx:196`

`AlertDialogAction` renders Radix `Dialog.Close` internally (verified in `node_modules/@radix-ui/react-alert-dialog/dist/index.mjs:85`). Clicking "Delete" closes the dialog immediately, so `pending ? 'Deleting…'` and the `{error && <p>…}` blocks inside all three dialogs are **unreachable**. The mutation runs in the background; a failure is never shown.

**Fix:** `onClick={(e) => { e.preventDefault(); handleDelete() }}` — Radix `composeEventHandlers` skips the built-in close when the click is `defaultPrevented`. Alternative: replace Action with a plain `Button` and close via `setOpen(false)` on success only.

### ✅ 2. Zod validator errors may surface as a raw JSON blob

> Fixed — `useSubmit` now detects the JSON issues blob (`createServerFn.ts:882` confirms it's `JSON.stringify(issues)`) and joins the `message` fields.

**File:** `src/server/tanks.ts` (the `.refine` + `.int()`/`.positive()` rules)

When `createServerFn().validator()` throws a ZodError, `err.message` reaching `useSubmit` is likely the stringified issues array — the user could see `[{"code":"custom","message":"Provide all three dimensions or none","path":[]}]` instead of a readable message.

**Verify first:** submit the tank form with only `lengthCm` filled and look at the error text.

**Fix:** pretty-print zod issues in `useSubmit`/`TankForm`, or add a client-side check that catches partial dims before submit.

---

## Improvements

### ✅ 3. `lib/utils.ts` is dead — and it owns two dependencies

> Fixed — deleted `lib/utils.ts`, uninstalled `clsx` + `tailwind-merge`. All `cn()` calls keep using the `cn` package (shadcn's compiled clsx+tailwind-merge replacement, which is what the generated `ui/` components already import).

**File:** `src/lib/utils.ts`

Zero importers; all 19 `cn()` call sites import from the `cn` npm package. `clsx` and `tailwind-merge` are in `package.json` solely for this file.

**Fix (pick one):**

- Delete `lib/utils.ts`, `npm uninstall clsx tailwind-merge`
- Or the more shadcn-idiomatic direction: keep `utils.ts`, switch all `from 'cn'` → `from '#/lib/utils.ts'`, uninstall `cn`

### ✅ 4. Volume formula duplicated; shared helper can't be imported client-side

> Fixed — `tankVolumeLiters` moved to new `src/lib/units.ts` (pure, db-free). `lib/tanks.ts`, `lib/rooms.ts`, `lib/dashboard.ts`, and `tank-form.tsx` all import it from there; the form's inline formula is gone.

**File:** `src/components/tank-form.tsx:57` (inline `l*w*h/1000` vs `tankVolumeLiters` in `src/lib/tanks.ts:15`)

`lib/tanks.ts` imports `db` — importing `tankVolumeLiters` from a client component would drag `pg`/`drizzle-orm` into the browser bundle.

**Fix:** move pure helpers (`tankVolumeLiters`, future unit converters) into a dependency-free module (`lib/format.ts` or new `lib/units.ts`); `lib/tanks.ts` and client code both import from there.

### ✅ 5. Tank input shape defined three times

> Fixed — new `src/lib/tanks-schema.ts` holds the zod schema + `export type TankInput = z.infer<...>`. `server/tanks.ts` uses it for both validators (update = `tankInput.and(z.object({id}))` since `.extend()` doesn't exist on refined schemas), `lib/tanks.ts` re-exports the type, and `tank-form.tsx`'s `TankFormValues` interface was deleted.

**Files:** `src/lib/tanks.ts:5` (`TankInput`), `src/server/tanks.ts:12` (zod `tankInput`), `src/components/tank-form.tsx:15` (`TankFormValues`)

Already drifted once — the dims change required touching all three.

**Fix:** move the zod schema to a client-safe module (`lib/tanks-schema.ts`), export `type TankInput = z.infer<typeof tankInput>`, and have the form extend it. Server fn imports the same schema.

### ✅ 6. Guarded-back logic copied ~5 times

> Fixed — new `useGoBack({to, params})` hook (`src/hooks/use-go-back.ts`) used by `BackButton`, `rooms/new` + `rooms/$roomId`, `tanks/new` + `tanks/$tankId` (index + edit). Also unified the two APIs: `BackButton`'s untyped `history.replace(string)` is now a typed `navigate`.

**Files:** `src/components/back-button.tsx:18`, `src/routes/_authenticated/rooms/new.tsx:70`, `src/routes/_authenticated/rooms/$roomId.tsx:71`, `src/routes/_authenticated/tanks/new.tsx:63`, `src/routes/_authenticated/tanks/$tankId/edit.tsx:38`, `tanks/$tankId/index.tsx:58`

The `canGoBack() ? back() : navigate(fallback, {replace:true})` block is repeated everywhere.

**Fix:** `useGoBack(fallback)` hook (returns a callback); `BackButton` and all call sites use it.

### ✅ 7. `useSubmit` — no in-flight guard

> Fixed — `inFlight` ref guard added (ref, not state: a double-click fires twice before React re-renders, so `pending` alone can't catch it). Skipped the mounted-component guard deliberately — setState on an unmounted component is a documented noop in React 18+, so it would be dead code.

**File:** `src/hooks/use-submit.ts`

Double-clicking a submit button fires the mutation twice (e.g. two rooms created). Also no unmounted guard — React 18 tolerates it, but a `mounted` ref is cheap.

**Fix:** early-return when already pending (track via ref so it's synchronous); skip state updates after unmount.

### ✅ 8. Table rows are mouse-only

> Fixed — rows are `tabIndex={0}` + `role="link"` with Enter/Space activation and a `focus-visible` style. `DeleteRowButton` also got `group-focus-within:`/`focus-visible:` reveal so tabbing never lands on an invisible button. (Skipped real `Link` rows — user opted for the lighter fix.)

**File:** `src/components/data-table.tsx:46`

`<tr onClick>` has no `tabIndex`, `onKeyDown`, or `role` — keyboard users can't open a tank/room row.

**Fix:** `tabIndex={0}` + Enter/Space handler; or better, render a `Link` in the first cell (stretched-link) — gives keyboard access, middle-click, copy-link, and preloading for free.

### ✅ 9. Unused dependencies

> Fixed — uninstalled `@tanstack/react-form`, `@tanstack/match-sorter-utils`, `@faker-js/faker`, `@tailwindcss/typography`; removed the `@plugin` line from `styles.css`. (`clsx`/`tailwind-merge` already gone via #3.)

- `@tanstack/react-form`, `@tanstack/match-sorter-utils`, `@faker-js/faker` — zero imports anywhere
- `@tailwindcss/typography` — `@plugin` in `styles.css:3` but `prose` is never used; also adds dead CSS weight

**Fix:** `npm uninstall` the four; remove the `@plugin` line. (Keep `clsx`/`tailwind-merge` until finding 3 is decided; `cn`, `dialog`-related deps stay.)

### ✅ 10. Rate limiter buckets never evicted

> Fixed — lazy sweep: at most once per `windowMs`, iterate the map and delete buckets whose newest timestamp is past the window. (Filter-on-read alone can't evict because stale buckets belong to IPs that never request again.)

**File:** `src/server/rate-limit.ts`

One `Map` entry per IP per key, kept forever even after the window expires.

**Fix:** delete the bucket when the filtered `timestamps` array is empty.

### ✅ 11. Locale-dependent date formatting — hydration mismatch risk

> Fixed — `formatDate`/`formatDateTime` now use prebuilt `Intl.DateTimeFormat('en-US', {dateStyle: 'medium'[, timeStyle: 'short']})` instances — deterministic on server and client (and slightly nicer output: "Mar 15, 2024, 3:30 PM").

**File:** `src/lib/format.ts`

`toLocaleDateString()`/`toLocaleString()` use the ambient locale — Node's ICU locale (SSR) vs the browser's locale can differ, producing different strings and a hydration mismatch for non-en-US browsers.

**Fix:** pin `Intl.DateTimeFormat('en-US', {...})` / `Intl.DateTimeFormat('en-US', {dateStyle, timeStyle})` — explicit and deterministic.

### ⏭️ 12. `no-shadow` warnings in generated `ui/sidebar.tsx`

> Skipped — user opted to leave the 2 warnings. (False-positive-ish: `(open) => !open` updater param shadows the outer `const open`, but they mean the same thing here.)

**File:** `eslint.config.js`

2 warnings that will reappear every time the shadcn sidebar is regenerated.

**Fix:** override block in eslint config: `{ files: ['src/components/ui/**'], rules: { 'no-shadow': 'off' } }` — generated code, don't hand-fix.

### ⏭️ 13. Tank detail tabs aren't linkable / back-navigable

> Skipped — agreed with user: tabs-in-history is an anti-pattern (Back should leave the page, not rewind tab switches). If deep-linking is ever wanted later, the right version is `navigate({search: {tab}, replace: true})` — URL stays canonical with no history entries.

**File:** `src/routes/_authenticated/tanks/$tankId/index.tsx`

`tab` is local `useState` — no deep link, back button skips over tab switches. Contradicts the established "history restores UI state" model (same as `?room=` on `/tanks`), and Step 3 (maintenance) lives inside a tab.

**Fix:** `validateSearch` + `navigate({ search: { tab } })` — mirrors the room-filter pattern already proven on `/tanks`.

### ✅ 14. `TanStackDevtools` renders unconditionally

> Fixed — wrapped in `{import.meta.env.DEV && ...}` in `__root.tsx`.

**File:** `src/routes/__root.tsx:93`

Likely a no-op in prod, but the code still ships.

**Fix:** `{import.meta.env.DEV && <TanStackDevtools .../>}`

---

## Nitpicks

### ✅ 15. `React.SubmitEvent` vs `React.FormEvent` inconsistency

> Fixed — standardized on `SubmitEvent`, *not* `FormEvent`: `@types/react@19` deprecates `FormEvent` ("doesn't actually exist") and `onSubmit` is typed `SubmitEventHandler`. `tank-form.tsx`, `login.tsx`, `rooms/$roomId.tsx` converted; `rooms/new.tsx` was already correct.
`rooms/new.tsx:25` uses `SubmitEvent`; `login.tsx:27`, `rooms/$roomId.tsx:56`, `tank-form.tsx:51` use `FormEvent`. Pick one (probably `FormEvent` — most widely used).

### ✅ 16. `ResourceNotFound.to` narrow union type
`src/components/not-found.tsx:10` — `to: '/rooms' | '/tanks'` is brittle; use `LinkProps['to']` or `string`.

> Fixed — `to` is now `LinkProps['to']`.

### ✅ 17. Rename has no success feedback
`src/routes/_authenticated/rooms/$roomId.tsx` — after rename, nothing confirms it worked.

> Fixed — added shadcn `sonner` toast (`ui/sonner.tsx`, `<Toaster />` mounted in `__root`). Generated component adapted to track our manual `.dark` class via `MutationObserver` instead of `next-themes` (uninstalled). `toast.success('Room renamed')` on save.

### ✅ 18. Login redirect guard allows `//evil.com`

> Fixed — guard now requires `startsWith('/') && !startsWith('//')`.
`src/routes/login.tsx:40` — `startsWith('/')` permits protocol-relative URLs; in practice `history.replace('//x')` stays in-app (treated as pathname → 404), but `&& !startsWith('//')` is the belt-and-braces version.

### ⏭️ 19. Unused generated UI components — SKIPPED (keep; Steps 3–5 will need them)
`ui/dialog.tsx`, `ui/dropdown-menu.tsx`, `ui/slider.tsx`, `ui/switch.tsx` — zero importers. Recommend **keeping** (`dialog` at least will be needed for Steps 3–5) — just noting they're dead today.

### ✅ 20. `DATABASE_URL!` non-null assert

> Fixed — `db/index.ts` throws `'DATABASE_URL environment variable is not set'` at startup if missing.
`src/db/index.ts:5` — missing env yields a cryptic `pg` error; a friendly throw helps future setup.

### ✅ 21. `TanstackQueryProvider` — dead export

> Fixed — deleted the empty default export. `getContext()` + `setupRouterSsrQueryIntegration` remain (TanStack Query *is* wired into the router — this was only a template leftover).
`src/integrations/tanstack-query/root-provider.tsx:10` — empty function, unused.

### ✅ 22. `autoFocus` inconsistency

> Fixed — `autoFocus` added to the shared `TankForm` name input; covers both `tanks/new` and `tanks/$tankId/edit`.
`rooms/new.tsx` autofocuses the name input; `tanks/new.tsx` and `tanks/$tankId/edit.tsx` don't.

### ⏭️ 23. Theme icon one-frame flash — SKIPPED (imperceptible; lazy init would cause hydration mismatch)
`src/components/app-sidebar.tsx:56-61` — `dark` starts `false` and corrects post-mount → dark-mode users see the Moon icon for a frame. On reconsideration the lazy-`useState` fix is wrong: SSR HTML contains Moon, lazy init renders Sun on first client render → hydration mismatch. Current pattern is the SSR-safe standard; the only alternative (render no icon until mounted) trades the flash for an empty button.

### ⬜ 24. `getNavData` refetches on every `router.invalidate()`
`src/routes/_authenticated.tsx:22` — sidebar re-queries rooms+tanks on every mutation anywhere. Harmless at this scale; noting the coupling for when Query adoption lands.

### ⬜ 25. `0001` migration contains a rename
`drizzle/0001_flashy_maginty.sql` — `volume_liters › length_cm` rename instead of `DROP`+`ADD`. Moot locally (DB re-seeded), but hand-edit the file before it ever runs against real data.

---

## Checked — not findings

- CSRF middleware (`start.ts`) + session cookies (`secure`, `httpOnly`, `sameSite=lax`, `__Host-` prefix) — solid
- `authMiddleware` on all server fns; zod validators on all mutations
- `DeleteRowButton` correctly stays open on error — *once finding 1 is fixed*
- `onSamePage` href-vs-pathname edge cases — cosmetic only
- `listTanks`/`getDashboard` pulling all tests+logs then `.find()` in JS — right-sized for current scale (revisit at ~thousands of rows)
- `rooms`/`tanks` layout `route.tsx` + `notFoundComponent` — correct TanStack idiom
- `useEffect`/`document`/`localStorage` usage — all client-side guarded or effect-scoped; SSR-safe
