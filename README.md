# Sweety – Blood Glucose Tracker

Sweety is a complete blood glucose tracking web app. People log up to four glucose readings each day (morning fasting, after breakfast, after lunch, and after dinner), review their daily and monthly patterns, and keep every reading private to their own account.

The UI is a clean healthcare dashboard with a white/lavender background, soft pink and purple accents, rounded cards, and a responsive mobile layout.

## Features

- **Accounts and sessions**: register, log in, restore a session, and log out. Passwords are hashed with bcrypt. Sessions use signed JWTs.
- **Reading management**: add, edit, and delete readings with a confirmation dialog. Validation errors are shown next to the field that needs attention.
- **Clear rules**: whole-number glucose values from 40 to 600 mg/dL, four allowed time slots, one reading per slot per day, a maximum of four readings per day, and no future dates.
- **Three reports**: daily, month-to-date, and full previous calendar month. Each shows highest, lowest, one-decimal average, count, summary cards, and a reading table. Month reports also show a daily-average line chart.
- **Dashboard**: today's statistics, today's four slots, a monthly time-in-range ring, recent readings, and quick add/edit actions.
- **Empty, loading, and error states** on every data screen.
- **Privacy**: every reading and report query is limited to the authenticated user. A client-supplied `userId` is never accepted.
- **Database-level integrity**: PostgreSQL `DATE`, enum, unique index, and check constraints back up the API validation.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui-style components (Radix UI primitives), React Router, TanStack Query, React Hook Form, Zod, Recharts, Sonner |
| Backend | Node.js, Express 5, TypeScript, PostgreSQL, Prisma ORM, JWT (`jsonwebtoken`), bcrypt, Zod, Helmet, CORS |
| Testing | Vitest, Supertest, React Testing Library, `@testing-library/user-event`, jsdom |
| Database | PostgreSQL 16 (works with PostgreSQL 14+) |

## Project structure

```text
Sweety/
├── client/                       # React + Vite single-page app
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/AuthLayout.tsx
│   │   │   ├── layout/AppShell.tsx
│   │   │   ├── layout/ProtectedRoute.tsx
│   │   │   ├── readings/ReadingFormDialog.tsx
│   │   │   ├── readings/DeleteReadingDialog.tsx
│   │   │   ├── readings/DateTile.tsx
│   │   │   ├── readings/SlotIcon.tsx
│   │   │   └── ui/             # shadcn/ui-style primitives
│   │   ├── context/AuthContext.tsx
│   │   ├── lib/                # API client, dates, constants, validation, types
│   │   ├── pages/              # Login, Register, Dashboard, Readings, Reports, 404
│   │   ├── test/setup.ts
│   │   ├── App.tsx             # React Router routes
│   │   ├── index.css           # Tailwind layers and design tokens
│   │   └── main.tsx
│   ├── components.json          # shadcn/ui configuration
│   ├── tailwind.config.ts
│   ├── vite.config.ts           # Vite dev proxy and Vitest config
│   └── .env.example
├── server/                       # Express REST API
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/          # SQL migrations, including DB check constraint
│   │   └── seed.ts              # Demo user and ~2 months of readings
│   ├── src/
│   │   ├── config/env.ts        # Zod-validated environment variables
│   │   ├── controllers/         # HTTP request/response handling
│   │   ├── lib/                 # Prisma client, errors, date helpers, async wrapper
│   │   ├── middleware/          # JWT auth, Zod validation
│   │   ├── routes/              # Express routers
│   │   ├── services/            # Business logic and database access
│   │   ├── types/express.d.ts   # Request augmentation
│   │   ├── validation/          # Zod request schemas
│   │   ├── app.ts               # Express app factory (used by tests too)
│   │   └── server.ts            # Listener and graceful shutdown
│   ├── tests/                   # Vitest + Supertest integration tests
│   ├── vitest.config.ts
│   └── .env.example / .env.test.example
├── package.json                  # npm workspaces and root scripts
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or newer (tested on Node 26) and npm 10 or newer.
- PostgreSQL 14 or newer. Docker is optional but is the quickest way to start a local database.

### 1. Install dependencies

```bash
npm install
```

This installs both workspaces (`server` and `client`) from the repository root.

### 2. Start PostgreSQL

The example environment files use port `54330` so they do not collide with a default local PostgreSQL on `5432`. Start a dedicated container:

```bash
docker run -d --name sweety-postgres \
  -e POSTGRES_USER=sweety \
  -e POSTGRES_PASSWORD=sweety \
  -e POSTGRES_DB=sweety \
  -p 127.0.0.1:54330:5432 \
  postgres:16-alpine
```

Create the separate test database used by the backend test suite:

```bash
docker exec sweety-postgres psql -U sweety -d postgres -c "CREATE DATABASE sweety_test;"
```

If you already have PostgreSQL, create databases named `sweety` and `sweety_test` instead and update the connection strings in the env files.

### 3. Configure environment variables

```bash
cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
cp client/.env.example client/.env
```

Edit `server/.env`:

- Set a long random `JWT_SECRET` (at least 32 characters). For example:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- Change `DATABASE_URL` if your PostgreSQL host, port, user, or database differ.
- Keep `BCRYPT_ROUNDS=12` for normal use.

`server/.env.test` points at `sweety_test` and is only used by Vitest. The test runner refuses to run if the test `DATABASE_URL` does not contain `test`.

`client/.env` can stay empty in development because Vite proxies `/api` to `http://127.0.0.1:4000`. Set `VITE_API_URL` (including `/api`) only when the API is on another origin.

### 4. Apply database migrations

For local development (applies migrations and generates the Prisma client):

```bash
npm run db:migrate
```

For an environment that should only apply existing migrations:

```bash
npm run db:deploy
```

Migrations live in `server/prisma/migrations/`. The initial migration creates the enum, tables, indexes, foreign key, unique constraint, and the glucose range check constraint.

### 5. Seed demo data

```bash
npm run db:seed
```

The seed is safe to re-run. It replaces only the demo account and its readings, and creates data for the whole previous month plus the current month through today.

Demo login:

```text
Email:    demo@sweety.app
Password: Sweety123!
```

### 6. Run the app in development

```bash
npm run dev
```

- Frontend: <http://127.0.0.1:5173>
- API: <http://127.0.0.1:4000>
- Health check: <http://127.0.0.1:4000/api/health>

`npm run dev` starts the API with `tsx watch` and the Vite dev server together.

### Production-style run from one origin

```bash
npm run build
# Set SERVE_CLIENT=true in server/.env, then:
npm run start
```

With `SERVE_CLIENT=true`, Express serves the built files from `client/dist` and falls back to `index.html` for client-side routes, so the app runs at <http://127.0.0.1:4000>. Run `npm run db:deploy` before starting in a new environment.

## Deploy to production (Vercel + Render + Neon)

Target architecture:

| Part | Host | Notes |
| --- | --- | --- |
| Frontend (React/Vite) | Vercel | Static build from `client/dist`, SPA rewrites in `client/vercel.json` |
| Backend (Express API) | Render | Web Service built from the repo root, listens on `0.0.0.0` and Render's `PORT` |
| PostgreSQL | Neon | Separate production database; pooled URL for the app, direct URL for migrations |

Never use the local demo database in production and do not run `npm run db:seed` against Neon. The seed creates a demo account with a known password and is for local development only.

### 1. Create the Neon database

1. Create a Neon project and database for production.
2. Copy two connection strings from the Neon dashboard:
   - **Pooled** (the host contains `-pooler`): used by the app as `DATABASE_URL`.
   - **Direct** (no `-pooler`): used by Prisma migrations as `DIRECT_URL`.
3. Make sure each string includes `?sslmode=require` (add it if Neon does not include it).
4. Keep `DIRECT_URL` for migrations only. Prisma uses it automatically for `prisma migrate deploy` because it is set in `schema.prisma`.

### 2. Deploy the backend on Render

1. Create a **Web Service** and connect the GitHub repository.
2. Settings:
   - **Root Directory:** repository root (the project uses npm workspaces).
   - **Runtime:** Node. Use Node 22 (set the `NODE_VERSION` environment variable to `22` or add an `.nvmrc`).
   - **Build Command:** `npm install --include=dev && npm run db:generate -w server && npm run build -w server`
   - **Start Command:** `npm run start -w server`
   - **Pre-Deploy Command:** `npm run db:deploy -w server`
   - **Health Check Path:** `/api/health`
3. Add these environment variables in the Render dashboard (never commit them):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon pooled connection string |
| `DIRECT_URL` | Neon direct connection string |
| `JWT_SECRET` | New random value, at least 32 characters (for example 64 hex characters) |
| `JWT_EXPIRES_IN` | `7d` |
| `BCRYPT_ROUNDS` | `12` |
| `CORS_ORIGIN` | `https://<your-vercel-domain>` (see CORS below) |
| `APP_TIMEZONE` | `Asia/Kolkata` |
| `SERVE_CLIENT` | `false` |

Notes:

- Do not set `PORT`. Render injects it and the server reads it.
- Do not set `HOST`. When `NODE_ENV=production` the server binds to `0.0.0.0`.
- Generate `JWT_SECRET` locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- The Prisma CLI is a normal dependency and the build runs `prisma generate` before `tsc`, so the compiled server can start with only production dependencies.

### 3. Deploy the frontend on Vercel

1. Create a **New Project** and import the GitHub repository.
2. Settings:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add this environment variable for the Production environment (and Preview only if needed):

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` |
| `VITE_SHOW_DEMO_CREDENTIALS` | `false` (optional; do not set in production) |

`VITE_API_URL` is read at build time, so set it before the first build and redeploy after changing it. Include `/api` at the end. Never put secrets in a `VITE_*` variable; every `VITE_*` value is visible in the browser.

`client/vercel.json` rewrites all paths to `/index.html`. This makes direct links and browser refreshes work on `/dashboard`, `/readings`, `/reports` and the other client routes. Static files such as `/favicon.svg` and the built assets are still served normally.

### 4. Configure CORS

Render and Vercel run on different origins, so the API must allow the frontend origin.

1. Deploy Vercel first and note the production domain, for example `https://sweety.vercel.app`.
2. In Render, set `CORS_ORIGIN` to that exact origin. Use a comma-separated list for more origins, for example `https://sweety.vercel.app,https://sweety-git-main-yourteam.vercel.app`.
3. Do not add a trailing slash. Include `https://` and the exact host and port.
4. Save the variable and redeploy the Render service so the new value is loaded.

Vercel preview deployments get a random subdomain for each build. Only add a preview origin to `CORS_ORIGIN` if you need the preview to call the API, or use the Vercel production domain for testing.

### 5. Prisma migrations in production

Migrations are SQL files in `server/prisma/migrations/` and are applied with `prisma migrate deploy`. Prisma uses `DIRECT_URL` automatically for this command.

- **Automatic (recommended):** the Render Pre-Deploy Command `npm run db:deploy -w server` applies pending migrations on each deploy before the new version starts.
- **Manual:** from a machine with the repository and Neon access, run against the direct URL:

  ```bash
  DATABASE_URL="<neon-direct-url>" DIRECT_URL="<neon-direct-url>" npm run db:deploy -w server
  ```

Rules:

- Never run `prisma migrate dev`, `prisma migrate reset` or `npm run db:seed` against the production database.
- Do not use the local demo connection string in production.
- Back up important data before a migration that changes or removes columns.

### 6. Verify the deployment

1. Open `https://<your-render-service>.onrender.com/api/health`. It must return `200` with `{ "status": "ok" }`.
2. Open the Vercel URL. Register a new account and log in.
3. Add a reading for today and confirm it appears on the dashboard.
4. Open each report tab and confirm the data loads.
5. Open `/dashboard` directly in a new tab and refresh. The page must load, not return a 404.
6. If the browser shows a CORS error, check that `CORS_ORIGIN` matches the exact Vercel origin and that Render was redeployed after the change.

## Environment variables

### `server/.env`

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `4000` | API port (Render injects its own `PORT`) |
| `HOST` | `127.0.0.1` in development, `0.0.0.0` in production | Optional listen interface override |
| `DATABASE_URL` | `postgresql://sweety:sweety@127.0.0.1:54330/sweety?schema=public` | PostgreSQL connection string used by the app (on Neon, the pooled URL with `-pooler`) |
| `DIRECT_URL` | same as `DATABASE_URL` | Direct PostgreSQL connection used by Prisma migrations (on Neon, the URL without `-pooler`) |
| `JWT_SECRET` | long random string | Signs and verifies HS256 JWTs (minimum 32 characters) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `BCRYPT_ROUNDS` | `12` | bcrypt work factor (4–15) |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins |
| `APP_TIMEZONE` | `Asia/Kolkata` | IANA time zone used for "today" in the future-date rule and the seed script |
| `SERVE_CLIENT` | `false` | Serve `client/dist` from Express when `true` |

CORS note: Vite dev uses `http://127.0.0.1:5173` in the browser when opened at that address. If your browser uses `localhost:5173` while the API is on another origin, add `http://localhost:5173` to `CORS_ORIGIN` as well. In the default setup the browser calls `/api` through the Vite proxy, so CORS is not involved.

### `client/.env`

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | empty | Empty means same-origin `/api`. Otherwise set the full API base URL, e.g. `http://127.0.0.1:4000/api` |
| `VITE_SHOW_DEMO_CREDENTIALS` | empty | The "Explore the demo account" panel shows in local development and tests. Production builds hide it unless this is set to `true` at build time |

## Database design

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL` | Primary key |
| `name` | `VARCHAR(80)` | Display name |
| `email` | `VARCHAR(255)` | Unique, stored lowercase |
| `password_hash` | `VARCHAR(255)` | bcrypt hash, never returned by the API |
| `created_at`, `updated_at` | `TIMESTAMPTZ(3)` | Timestamps |

### `readings`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `SERIAL` | Primary key |
| `user_id` | `INTEGER` | Foreign key to `users.id`, `ON DELETE CASCADE` |
| `date` | `DATE` | Calendar date, no timezone |
| `time_slot` | `TimeSlot` enum | `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER` |
| `glucose_value` | `INTEGER` | mg/dL, checked to be between 40 and 600 |
| `created_at`, `updated_at` | `TIMESTAMPTZ(3)` | Timestamps |

### How integrity is enforced

- **One reading per slot per user per day**: unique index `reading_user_date_slot_key` on `(user_id, date, time_slot)`. Duplicate and concurrent creates are rejected by PostgreSQL and mapped to `409 DUPLICATE_READING`.
- **Maximum four readings per day**: there are exactly four enum values, and each slot can appear only once per user and date, so more than four readings in a day is impossible at the database level.
- **Glucose range**: Zod rejects invalid input at the API boundary. The migration also adds `CHECK (glucose_value BETWEEN 40 AND 600)` so direct database writes cannot store invalid values.
- **Ownership**: update, delete, and read queries include `user_id` from the verified JWT. Another user's reading returns `404` so its existence is not disclosed.
- **Concurrency**: writes rely on database constraints rather than read-then-write checks. A concurrent duplicate request produces one `201` and the rest `409`.

Dates are stored as PostgreSQL `DATE` and exchanged as `YYYY-MM-DD` strings. "Today" for the future-date rule uses `APP_TIMEZONE` (default `Asia/Kolkata`), not the server's UTC clock. This means a reading for today is accepted after midnight in India even when the UTC date is still the previous day. Report ranges also work on calendar dates only, so daily and monthly boundaries do not shift with time zones.

## API reference

Base path: `/api`.

Authenticated routes require:

```http
Authorization: Bearer <jwt>
```

### Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Runs `SELECT 1` against the database. Returns `200 { "status": "ok" }` when the database is reachable, or `503 { "status": "error", "message": "Database unavailable." }` when it is not. No connection details or internal errors are returned. |

### Error format

Every error uses the same JSON envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "details": {
      "fieldErrors": {
        "glucoseValue": ["Glucose value must be at most 600 mg/dL."]
      },
      "formErrors": []
    }
  }
}
```

`details` is included only when it adds information. Error codes used by the API include `VALIDATION_ERROR`, `INVALID_JSON`, `UNAUTHENTICATED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `EMAIL_IN_USE`, `DUPLICATE_READING`, `READING_NOT_FOUND`, `NOT_FOUND`, and `INTERNAL_SERVER_ERROR`.

### Authentication

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | No | Create an account and start a session |
| `POST` | `/api/auth/login` | No | Log in with email and password |
| `GET` | `/api/auth/me` | Yes | Return the current public user |

`POST /api/auth/register` body:

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "password": "StrongPass1"
}
```

`POST /api/auth/login` body:

```json
{
  "email": "asha@example.com",
  "password": "StrongPass1"
}
```

Both return `{ "token": "<jwt>", "user": { "id", "name", "email", "createdAt", "updatedAt" } }`. Registration returns `201`; login returns `200`. `GET /api/auth/me` returns `{ "user": { "id", "name", "email", "createdAt" } }`.

Validation rules:

- Name: 2–80 characters after trimming.
- Email: valid address, trimmed and lowercased, at most 255 characters.
- Password: 8–72 characters.
- Login failures return the same `401 INVALID_CREDENTIALS` message for a wrong password and an unknown email.

### Readings

All reading routes require a valid token and only ever use the user ID from that token.

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| `GET` | `/api/readings` | List the user's readings | `200 { readings: [...] }` |
| `POST` | `/api/readings` | Create a reading | `201 { reading }` |
| `GET` | `/api/readings/:id` | Get one owned reading | `200 { reading }` |
| `PUT` | `/api/readings/:id` | Replace date, slot and value | `200 { reading }` |
| `DELETE` | `/api/readings/:id` | Delete an owned reading | `204` (no body) |

Optional list query parameters:

- `from`, `to`: inclusive `YYYY-MM-DD` bounds.
- `limit`: 1–500, default 200 (page size).
- `page`: 1–1000000, default 1.
- `order`: `asc` or `desc` (default `desc`), applied to date and time slot.

The response includes pagination metadata:

```json
{
  "readings": [],
  "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

Create/update body:

```json
{
  "date": "2026-12-23",
  "timeSlot": "AFTER_BREAKFAST",
  "glucoseValue": 132
}
```

A reading in a response has this shape:

```json
{
  "id": 42,
  "userId": 1,
  "date": "2026-12-23",
  "timeSlot": "AFTER_BREAKFAST",
  "glucoseValue": 132,
  "createdAt": "2026-12-23T08:15:00.000Z",
  "updatedAt": "2026-12-23T08:15:00.000Z"
}
```

Reading rules and error responses:

| Rule | Error |
| --- | --- |
| `glucoseValue` required, whole number, 40–600 | `400 VALIDATION_ERROR` with the reason in `details.fieldErrors.glucoseValue` |
| `timeSlot` must be one of the four allowed values | `400 VALIDATION_ERROR` |
| `date` required, real calendar date in `YYYY-MM-DD`, not in the future | `400 VALIDATION_ERROR` |
| One reading per slot per day for a user | `409 DUPLICATE_READING` |
| Maximum four readings per day | Enforced by the four slots + unique index; any extra attempt fails with `409` (repeated slot) or `400` (unknown slot) |
| Reading must exist and belong to the token user | `404 READING_NOT_FOUND` |
| Listing/creating/updating/deleting without a token | `401` |
| Unknown extra JSON fields, including `userId` | `400 VALIDATION_ERROR` |

### Reports

All report routes require a token and use only that user's readings. `date` is required in `YYYY-MM-DD` format for all three routes.

| Method | Path | Range |
| --- | --- | --- |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | The selected date only |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | First day of the selected month through the selected date, inclusive |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | The entire calendar month before the selected date's month |

Response:

```json
{
  "report": {
    "type": "month-to-date",
    "startDate": "2026-12-01",
    "endDate": "2026-12-23",
    "highest": 168,
    "lowest": 84,
    "average": 126.4,
    "count": 87,
    "readings": [
      {
        "id": 1,
        "userId": 1,
        "date": "2026-12-01",
        "timeSlot": "MORNING",
        "glucoseValue": 94,
        "createdAt": "2026-12-01T02:30:00.000Z",
        "updatedAt": "2026-12-01T02:30:00.000Z"
      }
    ]
  }
}
```

- `average` is rounded to one decimal place using `Math.round((sum / count + Number.EPSILON) * 10) / 10`.
- `readings` are sorted by date ascending, then time slot in the enum order: morning, after breakfast, after lunch, after dinner.
- Empty ranges return `highest: null`, `lowest: null`, `average: null`, `count: 0`, and `readings: []` with status `200`. The frontend turns this into friendly empty states.
- Monthly rollover works across years (for example, `date=2026-01-15` reports December 2025) and leap years (February 2024 ends on the 29th).

### Status codes

| Code | Used for |
| --- | --- |
| `200` | Successful reads, login, updates, reports |
| `201` | Registration and reading creation |
| `204` | Reading deletion |
| `400` | Validation errors and malformed JSON |
| `401` | Missing/invalid token, wrong login credentials, deleted user |
| `404` | Unknown route, unknown reading, or another user's reading |
| `409` | Duplicate email or duplicate user/date/time-slot reading |
| `500` | Unexpected server errors (details are not leaked) |
| `503` | Health check failed because the database is unavailable |

## Frontend pages

| Route | Page | Highlights |
| --- | --- | --- |
| `/login` | Login | Email/password form, show/hide password, inline validation, demo autofill (local development only) |
| `/register` | Register | Name, email, password, confirmation, inline validation |
| `/dashboard` | Dashboard | Greeting, today's four stats, today's slot list with quick log/edit, monthly time-in-range ring, recent readings |
| `/readings` | Readings | Date-range filters and presets, responsive reading list with server-side pagination, add/edit dialog, delete confirmation dialog |
| `/reports` | Reports | Date picker, three report tabs, summary cards, daily-average area chart, paginated reading table, empty states |
| `*` | 404 | Friendly not-found screen with a link back to the app |

UI details:

- **Design**: white/lavender canvas, soft pink and purple gradients, rounded cards, Plus Jakarta Sans headings and Inter body text (bundled locally through Fontsource).
- **shadcn/ui-style components**: `Button`, `Card`, `Input`, `Label`, `Badge`, `Alert`, `Dialog`, `Select`, `Tabs`, and `Skeleton` are built on Radix UI primitives with `class-variance-authority`, `clsx`, and `tailwind-merge`.
- **State handling**: TanStack Query manages reading/report fetching, caching, loading and error states. Mutations invalidate both reading and report queries.
- **Auth handling**: the JWT is stored in `localStorage` under `sweety_token`. Protected routes wait for `/auth/me` before rendering. Any authenticated request that returns `401` clears the session and the cached queries and sends the user to `/login`.
- **Reading form**: occupied time slots for the chosen date are disabled; if all four are taken the form explains why it cannot submit. Server-side validation messages are mapped back to the matching fields.
- **Range labels**: the UI labels 70–180 mg/dL as "In range" for general context only (the same visual idea as a time-in-range ring). It is not medical advice; users should follow their care team's targets.

## Testing

### Run all tests

```bash
# one-time setup: test database must exist, and server/.env.test must be present
npm test
```

`npm test` runs the backend integration tests first, then the frontend React Testing Library tests. Before the backend tests run, `server/tests/globalSetup.ts` applies migrations to the test database with `prisma migrate deploy`. Each backend test starts with truncated `readings` and `users` tables.

Run only one side if needed:

```bash
npm run test -w server
npm run test -w client
```

### Backend tests (Vitest + Supertest, real PostgreSQL test database)

- **Authentication** (`tests/auth.test.ts`): registration, duplicate email (case-insensitive), bcrypt hash verification, safe response fields, input validation, extra-field rejection, login success, identical error for wrong password/unknown email, `/auth/me`, missing/malformed tokens, and deleted-user tokens.
- **Readings** (`tests/readings.test.ts`): auth required, ownership from token (client `userId` rejected), all required fields, boundaries 40 and 600, invalid values/types/decimals, invalid slot/date/format, future date rejection, duplicate slot `409`, same slot allowed for another user, four-per-day cap and fifth-reading rejection, five concurrent duplicate creates, DB check/unique constraints, list filters/ordering/limit/pagination, get/update/delete, invalid IDs, and cross-user read/update/delete isolation.
- **Reports** (`tests/reports.test.ts`): auth required and date validation, daily highest/lowest/average/count/slot order, one-decimal rounding, month-to-date boundaries and cross-user exclusion, previous-month range, January year rollover, leap-year February, and empty report shapes.
- **Timezone** (`tests/timezone.test.ts`): `Asia/Kolkata` default, UTC midnight boundary behavior, future-date validation, stored date round-trip, and daily/monthly report boundaries.
- **Health** (`tests/health.test.ts`): `GET /api/health` returns `200` with a reachable database and `503` without leaking connection details when the database is unavailable.
- **Frontend** (`client/src/pages/__tests__/`): React Testing Library tests for login validation (empty fields, invalid email, password visibility, demo autofill, hidden demo panel when the flag is off) and the 404 page.

### Type checks and production build

```bash
npm run typecheck
npm run build
```

- `npm run typecheck` runs `tsc --noEmit` for the server and `tsc --noEmit` for the client.
- `npm run build` runs `prisma generate`, compiles the server to `server/dist` and builds the client to `client/dist`.

## Security notes

- Passwords are hashed with bcrypt using a configurable cost (`BCRYPT_ROUNDS`, default 12). Plain-text passwords are never stored or returned. API responses use an explicit public-user mapper and never include `passwordHash`.
- JWTs are signed with HS256 using `JWT_SECRET` from the environment. Secrets and real `.env` files are gitignored; only `.env.example` files are committed. The server refuses to start if `JWT_SECRET` is shorter than 32 characters or required variables are missing.
- `requireAuth` verifies the token signature and algorithm, then loads the user so deleted accounts cannot keep using old tokens.
- All reading and report queries include the authenticated user's ID. There is no endpoint that accepts a user ID from the client.
- Zod validates every auth, reading, and report input. Request schemas are strict, so extra fields are rejected. JSON bodies are limited to 100 kB.
- Helmet sets safer HTTP headers, CORS is limited to configured origins, and unexpected errors return a generic `500` without stack traces or database details.
- The frontend stores the JWT in `localStorage` because the API is token-based/Bearer. This is common for single-page apps, but for a high-security production deployment consider adding Content Security Policy and moving to short-lived access tokens plus HttpOnly refresh cookies. Never put secrets in `VITE_*` variables.
- The app is a tracking tool, not a medical device. It does not provide diagnosis or treatment advice.

## Root scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run API (`tsx watch`) and Vite dev server together |
| `npm run build` | Build server and client for production |
| `npm run start` | Start the compiled API (`server/dist/server.js`) |
| `npm run typecheck` | Type-check server and client |
| `npm test` | Run backend and frontend test suites |
| `npm run db:migrate` | Create/apply development migrations with Prisma |
| `npm run db:deploy` | Apply existing migrations (used by tests and deployments) |
| `npm run db:seed` | Seed the demo account and readings |
| `npm run db:studio` | Open Prisma Studio for the development database |

## Design decisions and limits

- **Dates are calendar dates**: the API exchanges `YYYY-MM-DD` strings instead of timestamps. This keeps daily reports and slot uniqueness simple and avoids timezone drift in stored data.
- **Pagination**: `GET /api/readings` accepts `page` and `limit` (1–500, default 200) and returns `pagination` metadata (`page`, `limit`, `total`, `totalPages`) next to `readings`. The readings page requests 10 per page. Reports cover at most one calendar month, so the reports page paginates its reading table in the browser while summaries and the chart use all readings in the period.
- **Four-reading limit**: enforced without a trigger because the slot enum and unique index make a fifth reading per day impossible. If more slots are ever added, add a database trigger or transaction that counts that day's rows before inserting.
- **No refresh tokens**: sessions are a single JWT with a configurable expiry. Logging out clears it on the client. For multi-device revocation, add a token version or session table.
- **Average rounding**: the API returns numbers (for example `138`) and the UI formats averages with one decimal (`138.0`). The calculation is always rounded to one decimal in the API.
- **Demo seed coverage**: the seed fills the previous calendar month completely (except a few rest days) and the current month through today, including all four slots today, so all three reports and the dashboard have data immediately.

## Quick verification checklist

1. `npm run db:migrate` applies the migration without errors.
2. `npm run db:seed` prints the demo email, password, and reading count.
3. `npm test` passes both suites.
4. `npm run typecheck` and `npm run build` pass.
5. `npm run dev` opens the login page at <http://127.0.0.1:5173>. Log in with the demo account, add a reading, edit it, delete it with confirmation, and open each report tab with different dates.
