# AI Usage Disclosure (`AI_USAGE.md`)

## AI Tools Used

- **Antigravity AI Coding Assistant**: Used for architecture planning, Django REST Framework backend scaffolding, React + TypeScript UI implementation, Playwright E2E test authoring, deployment configuration, and documentation drafting.

## How AI Assisted

- Structured the two-repository layout (`warehouse-management-api` and `warehouse-management-ui`).
- Implemented Django models with partial unique constraints, transactional `select_for_update()` pallet load/unload services, JWT authentication with refresh blacklisting, and RBAC permission classes.
- Built the React 19 + TypeScript + Tailwind CSS dashboard, 5×5 warehouse grid, interactive SVG 7-day trend charts, shuttle console, and Admin user management UI.
- Authored Django `APITestCase` suites and Playwright end-to-end tests.
- Configured Vercel deployments for both the React UI and Django REST API with Vercel Marketplace Postgres.

## Manual & Automated Verification

- Verified Django system checks (`manage.py check`), database migrations (`makemigrations` / `migrate`), and idempotent seeding (`seed_wms` executed twice consecutively).
- Executed Django API tests (`python manage.py test -v 2`) covering auth, RBAC, load/unload validation, concurrency constraints, dashboard metrics, shuttle status, and seeding.
- Executed TypeScript compilation and Vite production build (`npm run build`).
- Executed Playwright E2E tests (`npm run test:e2e`) against live Django and Vite servers.
- Verified live Vercel deployments (`https://warehouse-management-ui-gamma.vercel.app` and `https://warehouse-management-api-lake.vercel.app/api/health/`) over HTTPS.

## Corrections & Refinements Made

- Added `src/vite-env.d.ts` and `@types/node` to resolve TypeScript definitions for `import.meta.env` and `playwright.config.ts`.
- Added `ActiveUserJWTAuthentication` so deactivated users' existing access tokens are immediately rejected rather than waiting for token expiry.
- Added `performed_by_username` text snapshots on `WarehouseTransaction` so removing user access does not break historical audit logs.
- Fixed `LoadPalletModal` polling reset behavior and hardened backend concurrency/validation edge cases.

## Limitations

- Real-time floor map synchronization uses 3-second HTTP polling rather than WebSockets.
- Shuttle telemetry is persisted in the database without physical PLC/hardware integration.
