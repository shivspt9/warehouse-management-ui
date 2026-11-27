# AI Usage Disclosure (`AI_USAGE.md`)

## AI Tools Used

- **Antigravity AI Coding Assistant**: Used for architecture planning, Django REST Framework backend scaffolding, React + TypeScript UI implementation, Playwright E2E test authoring, and documentation drafting.

## How AI Assisted

- Structured the two-repository layout (`warehouse-management-api` and `warehouse-management-ui`).
- Implemented Django models with partial unique constraints, transactional `select_for_update()` pallet load/unload services, JWT authentication with refresh blacklisting, and RBAC permission classes.
- Built the React 19 + TypeScript + Tailwind CSS dashboard, 5×5 warehouse grid, interactive SVG 7-day trend charts, shuttle console, and Admin user management UI.
- Authored Django `APITestCase` suites and Playwright end-to-end tests.

## Manual & Automated Verification

- Verified Django system checks (`manage.py check`), database migrations (`makemigrations` / `migrate`), and idempotent seeding (`seed_wms` executed twice consecutively).
- Executed Django API tests (`python manage.py test -v 2`) covering auth, RBAC, load/unload validation, concurrency constraints, dashboard metrics, shuttle status, and seeding.
- Executed TypeScript compilation and Vite production build (`npm run build`).
- Executed Playwright E2E tests (`npx playwright test`) against live Django and Vite servers.

## Corrections & Refinements Made

- Added `src/vite-env.d.ts` and `@types/node` to resolve TypeScript definitions for `import.meta.env` and `playwright.config.ts`.
- Added `ActiveUserJWTAuthentication` so deactivated users' existing access tokens are immediately rejected rather than waiting for token expiry.
- Added `performed_by_username` text snapshots on `WarehouseTransaction` so removing user access does not break historical audit logs.

## Limitations

- Live deployment to free-tier hosting providers requires account authentication and remote environment provisioning outside the local sandbox.
