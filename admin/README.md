# Routing Buddy — Admin

React + Vite + Tailwind admin console for Routing Buddy. Same brand palette
and DTOs as the mobile app (via `@route-buddy/contracts`).

## Quick start

Backend + mongo + redis + postgres must be running. From the repo root:

```bash
# One-time: seed realistic data
cd backend
npm run seed

# Start the admin dev server
cd ../admin
npm install
npm run dev        # http://localhost:5173
```

Log in with the seeded admin account:

```
admin@routebuddy.app / admin123
```

## Screens

| Route            | Page          | What it shows                                             |
|------------------|---------------|-----------------------------------------------------------|
| `/login`         | Login         | Email/password; admin role required                       |
| `/`              | Dashboard     | 4 KPI cards, delivery-status breakdown, 30-day logins     |
| `/users`         | Users         | Paginated table, search, plan filter, enable/disable      |
| `/parcels`       | Parcels       | Paginated + status filter + search; driver attribution    |
| `/subscriptions` | Subscriptions | Status filter, stripeCustomerId, MRR amounts              |
| `/ads`           | Ads           | CRUD with banner / startup-overlay placement              |
| `/logs`          | Logs          | activity_logs with action filter                          |

## Architecture

- `src/api/*` — one axios wrapper per resource. Unwraps `{ success, data }`
  envelopes; errors surfaced as `errorMessage(err)` strings.
- `src/auth/adminAuth.ts` — localStorage session. Driver accounts blocked
  client-side; backend's `requireRole('admin')` is the real gate.
- `src/components/*` — `Button`, `Badge`, `Card`, `Pagination`, `Sidebar`,
  `StatCard`, `Table`. No class libraries beyond Tailwind.
- `src/layout/AdminLayout.tsx` — sidebar + content frame.
- `src/pages/*` — one file per screen. Server-side pagination + filters.

## Build

```bash
npm run build     # dist/ is the deployable static bundle
npm run preview   # serve dist/ locally on :4173 to smoke-test
```

## Seeded data

After `backend/npm run seed` you should see:

- 1 admin user
- 15 driver accounts (70% free / 30% premium)
- ~150 parcels across Maryland cities
- 6 subscription records (trialing / active / past_due)
- 3 ads (2 banner, 1 overlay)
- ~200 activity_logs rows + matching analytics_events

The seeder is idempotent — rerun `npm run seed` without breaking anything.
For a clean reset: `npm run seed:reset`.
