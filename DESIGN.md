# System Architecture & Design (`DESIGN.md`)

## 1. Architecture Overview

GridSync WMS is structured as two decoupled repositories:

1. **`warehouse-management-api`** (Django + DRF + JWT): Owns relational persistence, transactional stock locking, role-based authorization, and analytics aggregation.
2. **`warehouse-management-ui`** (React + TypeScript + Vite + Tailwind CSS): Single-page application communicating over HTTPS/JSON with automatic JWT refresh and 3–5 second polling for near-real-time updates.

## 2. Database Schema

### `accounts.User`
Extends `AbstractUser` with:
- `role`: `ADMIN | TECHNICIAN | AUDITOR` (indexed)
- `full_name`: `CharField(150)`
- `created_at`, `updated_at`

### `warehouse.WarehouseLocation`
Represents all 25 cells (`A1`–`E5`):
- `code` (unique, `A1`..`E5`), `column` (`A`..`E`), `row` (`1`..`5`)
- `location_type`: `TRANSFER_POINT` (`A1`) or `STORAGE` (24 bays)
- `status`: `TRANSFER`, `EMPTY`, or `OCCUPIED`

### `warehouse.Pallet`
Represents active and unloaded pallets:
- `pallet_number`, `barcode`, `item_name`, `quantity` (`CheckConstraint: quantity >= 1`)
- `location`: nullable FK to `WarehouseLocation` (`PROTECT`)
- `is_active`: boolean distinguishing current warehouse stock from historical unloaded pallets
- `loaded_by` / `loaded_by_username` / `loaded_at`, `unloaded_by` / `unloaded_by_username` / `unloaded_at`
- **Partial Unique Constraints** (enforced at DB level on both SQLite 3.8+ and PostgreSQL):
  - `uniq_active_pallet_number`: unique `pallet_number` where `is_active = True`
  - `uniq_active_barcode`: unique `barcode` where `is_active = True`
  - `uniq_active_pallet_location`: unique `location` where `is_active = True AND location IS NOT NULL`

### `warehouse.WarehouseTransaction`
Immutable audit log of `LOAD` and `UNLOAD` operations with username and pallet snapshots so deleting a user never breaks audit history.

### `warehouse.OccupancyHistory`
Daily occupancy & free-capacity snapshots (`date` unique, `occupied_count`, `free_count`, `occupancy_percentage`, `loads_count`, `unloads_count`, `calculation_method`).

### `shuttle.Shuttle`
Stores `shuttle_id` (unique), `name`, `status` (`IDLE | ACTIVE | CHARGING | MAINTENANCE`), `battery_percentage` (`0–100`), `current_location`, and `last_updated`.

## 3. Seven-Day Historical Calculation

- Each day's occupancy percentage is computed as `(active_occupied_storage_locations / 24) * 100`, rounded to 2 decimal places.
- `A1` is excluded from the denominator (`24` storage bays total).
- Historical days (`D-6` through `D-1`) are seeded deterministically by `seed_wms` with matching transaction records; `D-0` (today) is recalculated live on every load, unload, and dashboard query.

## 4. Role Permissions Matrix

| Capability | ADMIN | TECHNICIAN | AUDITOR |
|---|---|---|---|
| View Dashboard & 7-Day History | Yes | Yes | Yes |
| View 5×5 Map & Pallet Details | Yes | Yes | Yes |
| View Shuttle Status | Yes | Yes | Yes |
| Load / Unload Pallets | Yes | Yes | No (`403`) |
| Update Shuttle Telemetry | Yes | No (`403`) | No (`403`) |
| Manage Users / Reset Passwords | Yes | No (`403`) | No (`403`) |

Permissions are enforced in DRF permission classes (`IsAdminRole`, `IsAdminOrTechnician`, `IsAdminOrReadOnly`, `IsAuthenticatedActiveUser`) and JWT user-active checks (`ActiveUserJWTAuthentication`).

## 5. Validation, Concurrency, and Error Handling

- **Atomic Locking**: Both `load_pallet` and `unload_pallet_at_location` execute inside `transaction.atomic()` with `select_for_update()` on the target `WarehouseLocation` (and `Pallet` on unload).
- **Database Integrity Fallback**: `IntegrityError` from partial unique constraints is caught and mapped to `409 Conflict` with clear error messages.
- **Consistent Error Shape**: `wms_exception_handler` normalizes DRF errors to `{ "detail": "...", "errors": {...} }`.

## 6. Key Trade-offs

- **Polling vs. WebSockets**: 3-second polling satisfies the `<5s` live update requirement without requiring Redis/Django Channels on free-tier hosting.
- **Partial Unique Constraints on Active Pallets**: Enforcing uniqueness where `is_active=True` prevents duplicate active pallets/barcodes while allowing a physical pallet ID or barcode to be reused after it has been unloaded.
