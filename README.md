# GridSync WMS — Warehouse Management System UI (`warehouse-management-ui`)

Production-quality React + TypeScript + Tailwind CSS frontend for the GridSync 5×5 Warehouse Management System.

## Documentation & Related Repositories

- **[Architecture & System Design (`DESIGN.md`)](./DESIGN.md)** — Database schema, partial unique constraints, RBAC matrix, concurrency handling, and 7-day occupancy calculation method.
- **[AI Usage Disclosure (`AI_USAGE.md`)](./AI_USAGE.md)** — Summary of AI assistance, manual/automated verification, and refinements.
- **[Backend API Setup Instructions (`warehouse-management-api`)](https://github.com/shivspt9/warehouse-management-api#setup--installation)** — Python/Django installation, environment variables, migrations, seeding (`seed_wms`), and full [API README](https://github.com/shivspt9/warehouse-management-api/blob/main/README.md).

## Overview

GridSync WMS provides real-time operational visibility and inventory control for an automated 5×5 warehouse bay (`A1`–`E5`), featuring:

- **5×5 Interactive Warehouse Map**: `A1` designated as the transient Transfer Point and 24 storage bays (`A2`–`E5`) color-coded green (Empty) / red (Occupied) with 3-second live polling.
- **Load & Unload Pallet Workflows**: Validated modal forms, duplicate pallet/barcode prevention, confirmation dialogs, and automatic transient clearance through `A1`.
- **Operations Dashboard**: Live KPI cards, 7-day occupancy & free-capacity trend charts, recent load/unload audit log, and active pallet inventory summary.
- **Shuttle Status Console**: Database-backed automated shuttle ID, status, battery level, location, and last-updated telemetry.
- **Admin User Management**: Role-based access control (`ADMIN`, `TECHNICIAN`, `AUDITOR`), search/filtering, user creation, role updates, password resets, and account activation/deactivation.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, Lucide Icons
- **Backend**: Python 3.12, Django 5.2, Django REST Framework, SimpleJWT (in sibling `warehouse-management-api` repository)
- **Testing**: Playwright E2E tests + Django REST API tests

## Installation & Configuration

```bash
# 1. Install frontend dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
```

Key environment variables in `.env`:

- `VITE_API_BASE_URL`: Backend API URL (e.g. `http://127.0.0.1:8000/api`)
- `E2E_BASE_URL`: Frontend URL for Playwright (`http://127.0.0.1:5173`)
- `E2E_API_URL`: Backend API URL for Playwright (`http://127.0.0.1:8000/api`)
- `E2E_ADMIN_USER`, `E2E_ADMIN_PASS`
- `E2E_TECH_USER`, `E2E_TECH_PASS`
- `E2E_AUDITOR_USER`, `E2E_AUDITOR_PASS`

## Running Locally

Start the backend API first (in `warehouse-management-api`):

```bash
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py seed_wms
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Then start the frontend dev server (in `warehouse-management-ui`):

```bash
npm run dev
```

Open `http://127.0.0.1:5173/login` and sign in using the usernames and passwords configured in your backend `.env` (`SEED_ADMIN_USERNAME`, `SEED_TECH_USERNAME`, `SEED_AUDITOR_USERNAME`).

## Testing Commands

```bash
# Typecheck & production build
npm run build

# Install Chromium for Playwright (first time)
npx playwright install chromium

# Run end-to-end tests against live backend + frontend
npm run test:e2e
```

## Deployment Links

- **Live Frontend UI (Vercel):** https://warehouse-management-ui-gamma.vercel.app
- **Live Backend API (Vercel):** https://warehouse-management-api-lake.vercel.app
- **API Health Check:** https://warehouse-management-api-lake.vercel.app/api/health/

## Known Limitations

- Real-time map synchronization uses 3-second HTTP polling instead of WebSockets; changes made by another user appear within 3–4 seconds.
- Free-tier PaaS hosting (such as Render free tier) may experience 30–50 second cold starts after periods of inactivity.
- Shuttle telemetry is persisted in the database without physical PLC/hardware integration.

## Deploy to Vercel

Deploy this repository with Vercel:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/shivspt9/warehouse-management-ui&project-name=warehouse-management-ui)
