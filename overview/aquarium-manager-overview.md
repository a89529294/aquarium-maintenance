# Aquarium Management System: Project Overview

_Status: planning nearly complete, schema not yet written. The app will be built with TanStack Start and hosted on Fly.io. Development starts locally. Next step is drafting the Drizzle schema and Postgres migration._

## 1. What this is

A personal web app for managing home aquariums. You organize your setup into **rooms**, each room contains **tanks**, and each tank tracks its maintenance history, water test results and photos.

- **Users:** just one (the owner). No public sign-up.
- **Platforms:** desktop web first, with a mobile-responsive layout. A true native mobile app will come later (see section 12) and is not part of the MVP.
- **Cost goal:** stay within Fly.io's Free plan ($5 of monthly usage once a card is added) if possible; a few dollars a month is acceptable.
- **Scope:** freshwater tanks only. Saltwater parameters (salinity, calcium, alkalinity) are out of scope.

## 2. Tech stack

| Layer              | Choice                                                               | Notes                                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language           | TypeScript everywhere                                                | Owner is comfortable with TS                                                                                                                                          |
| Framework          | **TanStack Start** (React, built on Vite)                            | Full-stack: UI and server code in one project. Server functions replace a separate REST backend. Reached 1.0 in October 2026                                          |
| Styling            | Tailwind                                                             | Responsive, desktop-first                                                                                                                                             |
| TanStack libraries | Router (comes with Start), Query, Table, Charts                      | Owner prefers TanStack libraries wherever one fits. Table for the water test table view                                                                               |
| Charts             | **TanStack Charts** (`@tanstack/charts`)                             | Stable 1.x, React adapter, typed. Use it for the water test chart                                                                                                     |
| Hosting            | **Fly.io Machines**                                                  | Start builds to a Node server (`.output/server/index.mjs`). Deployed with `fly.toml` and `fly deploy`; `auto_stop_machines` keeps compute cost near zero between uses |
| Backend            | TanStack Start **server functions** (and server routes where needed) | Typed end to end. Replaces the Hono backend from the earlier plan                                                                                                     |
| Database           | Fly **Managed Postgres** (Developer plan)                            | Accessed through **Drizzle ORM** (`node-postgres`) for typed queries and migrations. $4/mo, pauses when idle, daily backups, up to 5 GB storage                       |
| Photo storage      | **Tigris** object storage                                            | S3-compatible, accessed through `@aws-sdk/client-s3`. Free tier is 5 GB, 10k writes and 100k reads per month, zero egress fees                                        |
| Auth               | Custom username and password                                         | See section 5                                                                                                                                                         |

One project, one language. Server code reaches Postgres and Tigris through `process.env` (`DATABASE_URL`, S3 endpoint and credentials), set via `fly secrets` in production and `.env` locally. If a native app is built later, see section 12, because server functions are not a public REST API.

## 3. MVP scope

1. Create, rename and delete **rooms**.
2. Create, rename and delete **tanks** inside a room.
3. **Tank detail page** showing:
   - Last water change and last filter cleaning (both calculated from the log)
   - Latest water test values
   - Photo gallery, with the ability to choose a primary photo
   - Water test history, switchable between a **table view** and a **chart view**
4. Log a **water change** or **filter cleaning**, and edit or delete a saved entry.
5. Log a **water test**, and edit or delete a saved entry.
6. Upload, caption, delete and set a primary **photo**.
7. Log in and out.

### Not in the MVP

Fish and plant inventory, cleaning reminders, parameter alerts, multiple users, data export, glass cleaning or gravel vacuum tasks, native mobile app.

## 4. Data model

All timestamps are stored in **UTC** and converted to local time (Asia/Taipei) for display. Log forms default the date and time to now, and the user can edit them when logging something after the fact.

### rooms

- `id`
- `name`

### tanks

- `id`
- `room_id` (**nullable**, set to null if the room is deleted)
- `name`
- `volume_liters`
- `setup_date`
- `notes` (free text)
- `primary_photo_id` (nullable, points to a photo)

### photos

- `id`
- `tank_id` (**nullable**, set to null if the tank is deleted)
- `object_key` (file key in Tigris)
- `uploaded_at` (set automatically on upload)
- `caption` (optional)

### water_tests

- `id`
- `tank_id` (required, rows are deleted when the tank is deleted)
- `tested_at` (date and time)
- `ph`
- `ammonia_ppm`
- `nitrite_ppm`
- `nitrate_ppm`
- `tds_ppm`
- `temperature_c`

**Every measurement is optional**, so a quick nitrate-only check can be logged without filling in the rest. The pH column is a single value and does not distinguish the high-range pH test. The measurements come from the API freshwater master test kit plus a handheld TDS meter.

### maintenance_logs

- `id`
- `tank_id` (required, rows are deleted when the tank is deleted)
- `performed_at` (date and time)
- `type` (`water_change` or `filter_clean`)
- `notes` (optional)

A single table with a `type` column, so adding a new task type later (glass cleaning, gravel vacuum) needs no schema change. Water changes record **no** amount or percentage, only when they happened.

### users

- `id`
- `username`
- `password_hash`
- `created_at`

### sessions

- `id` (random session ID)
- `user_id`
- `expires_at`

### Derived values (not stored)

- **Last water change:** the most recent `maintenance_logs` row of type `water_change` for the tank.
- **Last filter cleaned:** the same, for type `filter_clean`.
- **Latest water parameters:** the most recent `water_tests` row.

### Deletion rules (decided)

| When this is deleted | Then                                                                                                                                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A **room**           | Its tanks are kept. Their `room_id` becomes null and they show under an "Unassigned" group in the UI until moved to another room.                                                                                            |
| A **tank**           | Its **photos are kept**: `photos.tank_id` becomes null and they show under "Unassigned photos", where they can be reassigned to a tank or permanently deleted. Its **water tests and maintenance logs are deleted** with it. |
| A **photo**          | The only action that removes the file from Tigris. Deleting a room or tank never touches Tigris.                                                                                                                             |

In the database: `ON DELETE SET NULL` for `tanks.room_id` and `photos.tank_id`, and `ON DELETE CASCADE` for `water_tests.tank_id` and `maintenance_logs.tank_id`. Because deleting a tank destroys its history, the UI should ask for confirmation first.

## 5. Authentication

- Username and password login. No sign-up page.
- The single account is **seeded once** by a small script that hashes the password and inserts it into Postgres.
- Passwords are hashed with **`crypto.scrypt`** (or argon2/bcrypt — running on Node means no Workers crypto limits to work around).
- A session row is stored in Postgres, and its ID is sent to the browser in an **HttpOnly cookie**.
- Login and logout are server functions. A Start middleware and route guard protect **every other route and server function, including photo URLs served from Tigris**, so nobody without a session can see tank photos.
- The users table exists even though there is only one user, so adding a second account later is easy.
- Session lifetime is 30 days, extended whenever the app is used.

**Proposed safeguards (not yet reviewed with the owner):** cookie set with `Secure`, `HttpOnly` and `SameSite=Lax` (or `Strict`), which covers most cross-site request risks for a same-origin app; basic rate limiting or a delay on failed logins to blunt password guessing, since the login endpoint is public.

## 6. Photos

- Primary photo is stored as `tanks.primary_photo_id`, not as a flag on each photo. This guarantees only one primary per tank, and switching it is a single update.
- If the primary photo is deleted, or reassigned to a different tank, the tank falls back to its **newest** remaining photo. A tank's primary photo must always belong to that same tank.
- The primary photo is the thumbnail on room and tank list pages.
- **Resizing happens in the browser before upload.** Each photo is shrunk to about **1600px wide** and compressed to **WebP** (JPEG as a fallback), using canvas or a small library such as `browser-image-compression`. A typical 3-5 MB phone photo becomes roughly 300-500 KB.
- Only the small version reaches Tigris. Originals stay on the user's device. The tradeoff is losing the ability to zoom into fine detail later.
- Photos are served through server code so the auth check applies: a server route streams the S3 `GetObject` response. No public or presigned Tigris URLs — that keeps the session check airtight.
- Photos are always uploaded from a tank's page. A photo only becomes unassigned when its tank is deleted (see Deletion rules in section 4).

### Alternative considered and rejected for now

Uploading originals to Tigris and resizing on delivery with an image proxy (e.g. imgproxy). It keeps originals but adds another service to run, and Tigris itself does no transformations. It can be revisited later.

## 7. Key server operations

These are implied by the features and will be detailed during build. In Start they are server functions (plus a server route for photo files if needed), not REST endpoints:

- Auth: login, logout, current session check
- CRUD for rooms and tanks
- Per tank: list, create, edit and delete water tests (sorted by date, used by both the table and the chart), list, create, edit and delete maintenance logs, list, upload, delete and set-primary for photos
- A tank summary that returns last water change, last filter cleaning and latest water test
- Unassigned items: list tanks with no room and photos with no tank, and reassign or delete them

The chart and the table are two views of the same water test list, so no extra backend work is needed for the toggle. The frontend renders the chart with TanStack Charts and the table with TanStack Table. TanStack Query can handle caching and refetching after edits.

**Rule for all of these:** the real logic (queries, "last cleaned" calculations, deletion rules) lives in plain TypeScript modules, and server functions are thin wrappers that validate input, check the session and call those modules. See section 12 for why.

## 8. Decisions log

| Decision            | Choice                                                                                | Why                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Database            | Fly Managed Postgres                                                                  | Managed with daily backups and HA for $4/mo, real constraints and `timestamptz`, no ops to babysit |
| Mobile              | Responsive web first                                                                  | Avoids committing to a native app early                                                            |
| Auth                | Custom username and password                                                          | Owner preference over hosted auth options                                                          |
| Users               | One account                                                                           | Personal use                                                                                       |
| Water test fields   | pH, ammonia, nitrite, nitrate, TDS, temperature                                       | What the owner actually tests                                                                      |
| Temperature unit    | Celsius                                                                               | Owner preference                                                                                   |
| Scope               | Freshwater only                                                                       | The owner's test kit is freshwater                                                                 |
| Editing logs        | Water tests and maintenance entries can be edited and deleted                         | Fixing typos                                                                                       |
| Maintenance types   | Water change, filter clean                                                            | Tracked separately                                                                                 |
| Water change amount | Not recorded                                                                          | Owner doesn't want the extra field                                                                 |
| Log timestamps      | Date and time, UTC in storage                                                         | Allows multiple tests per day                                                                      |
| Room deletion       | Tanks are kept, `room_id` set to null                                                 | Avoids accidental data loss                                                                        |
| Tank deletion       | Photos are kept (`tank_id` set to null), water tests and maintenance logs are deleted | Photos are worth keeping, a log with no tank is meaningless                                        |
| Charts              | TanStack Charts                                                                       | Owner prefers TanStack libraries first                                                             |
| Framework           | TanStack Start                                                                        | Full-stack in one project, fits the TanStack-first preference, deploys as a standard Node server   |
| Backend             | Start server functions, no Hono                                                       | One less moving part                                                                               |
| Hosting             | Fly.io Machines via Start                                                             | Managed Postgres and Tigris in one place; auto-stopping machines keep a single-user app cheap      |
| Object storage      | Tigris                                                                                | S3-compatible, 5 GB free tier, zero egress fees, same provider as the database                     |
| Dev approach        | Local first                                                                           | Postgres and MinIO run in Docker on the developer's machine, no Fly account needed until deploy    |
| Session lifetime    | 30 days, extended on use                                                              | Common default for a personal app                                                                  |
| Native app          | Later, web first                                                                      | Keep logic in plain modules so a REST layer can be added (see section 12)                          |
| Photo handling      | Resize in browser, store small version only                                           | Simple, fast, cheap                                                                                |
| Primary photo       | `primary_photo_id` on tank                                                            | One primary guaranteed                                                                             |
| History view        | Both chart and table                                                                  | Same data, toggle in UI                                                                            |

## 9. Open questions and next steps

**Immediate next step:** write the Drizzle schema and the first Postgres migration, and the password-seeding script.

**Still undecided:**

- Ordering of rooms and tanks: alphabetical, or manually reorderable? Assumed alphabetical for the MVP.

**To verify when building:**

- `fly.toml` specifics: machine size, `auto_stop_machines`, and how to run Drizzle migrations at deploy time (release command vs. a manual `fly ssh` step).
- Whether the app stays under the $5 Free plan allowance in practice — the $4 Postgres cluster is the main fixed cost; the app machine should spend most of its time stopped.
- Start specifics: how to do cookie sessions and middleware, the best way to stream S3 objects through a server route, and the exact Drizzle plus Postgres setup in a Start project. Check the current docs before writing the auth and photo code.
- Whether `created_at` and `updated_at` columns are wanted on rooms and tanks (cheap to add now, hard to backfill later).

## 10. Local development

Everything is built and tested locally first.

- Scaffold the TanStack Start project as a plain Node app (no Cloudflare Vite plugin), so `npm run dev` runs the normal Vite dev server.
- A `docker-compose.yml` provides **local Postgres** and **MinIO** (an S3-compatible stand-in for Tigris). Drizzle connects through `DATABASE_URL` in `.env`; the S3 client points at the MinIO endpoint with throwaway credentials. No Fly account is needed yet.
- Migrations are generated with `drizzle-kit generate` and applied locally with `drizzle-kit migrate`. The same migration files are applied to the real database at deploy time.
- Local and deployed data are separate, so test data never reaches production.
- MinIO is a close stand-in for Tigris (both speak S3), not an exact copy, so do a quick smoke test after the first real deploy.

## 11. Suggested build order

1. Scaffold the TanStack Start project for Node, add `docker-compose.yml` (Postgres + MinIO), Dockerfile and `fly.toml`, confirm `npm run dev` works
2. Drizzle schema, migration, user seed script
3. Auth: login and logout server functions, session middleware, route guard
4. Rooms and tanks CRUD (server functions, then UI)
5. Maintenance logs and the "last cleaned" display
6. Water tests with the table view, then the chart view
7. Photo upload with in-browser resize, gallery, primary photo
8. Unassigned tanks and photos views
9. Responsive polish for mobile screens
10. First deploy to Fly and smoke test

## 12. Future: native mobile app

**A native app will be needed eventually.** For now, mobile and desktop are both served by the responsive web app. To avoid a full rewrite later, keep these habits from day one:

- **Understand the catch with server functions.** They are typed calls between the web app and its own server, not a public REST API, so a native app cannot easily call them.
- **Keep logic in plain TypeScript modules.** Queries, business rules and calculations live in modules that do not depend on React or on Start. Server functions only validate, check the session and call them. Later, a thin REST layer (Start server routes) can expose the same modules to a native app.
- **Share types and validation.** Define validation schemas (for example Zod) once, next to those modules, so a future app can reuse them. A monorepo split is only worth doing when the native app actually starts.
- **Keep business logic out of React components.** Put calculations in plain functions and hooks that can be reused.
- **Prefer cookies now, but keep room for tokens.** Cookie sessions work great in browsers. A native app is easier with a bearer token, so the auth code should allow a token-based login to be added later without redoing it.

**Porting options, from least to most work:**

1. **PWA:** installable from the browser, no code change. Good first step.
2. **Capacitor:** wraps the existing web app in a native shell and adds camera and push notifications. Closest to zero rewrite.
3. **Expo (React Native):** a real native UI. The logic, types and a REST layer carry over, but screens are rewritten. TanStack Charts also lists a React Native adapter, marked experimental.

The likely path is PWA, then Capacitor if more native features are needed, and Expo only if the app outgrows a wrapped web view.
