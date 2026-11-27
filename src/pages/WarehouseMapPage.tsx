import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Box,
  Clock,
  Eye,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  User as UserIcon,
} from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { LoadPalletModal } from "../components/LoadPalletModal";
import { UnloadConfirmModal } from "../components/UnloadConfirmModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { LoadUnloadResponse, WarehouseLocation, WarehouseSummary } from "../types/wms";

const COLUMNS = ["A", "B", "C", "D", "E"] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

export function WarehouseMapPage() {
  const { canOperatePallets } = useAuth();
  const { showToast } = useToast();

  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [summary, setSummary] = useState<WarehouseSummary | null>(null);
  const [selectedCode, setSelectedCode] = useState<string>("A2");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [loadInitialCode, setLoadInitialCode] = useState<string | undefined>(undefined);
  const [unloadTarget, setUnloadTarget] = useState<WarehouseLocation | null>(null);

  const fetchLocations = useCallback(async (isBackground = false) => {
    try {
      const data = await wmsApi.getLocations();
      setLocations(data.locations);
      setSummary(data.summary);
      setLastSyncedAt(new Date());
      setError(null);
    } catch (err) {
      if (!isBackground) {
        setError(err instanceof ApiError ? err.message : "Failed to load warehouse map.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations(false);
    // Poll every 3 seconds so changes from other users appear within 5 seconds.
    const interval = window.setInterval(() => fetchLocations(true), 3000);
    return () => window.clearInterval(interval);
  }, [fetchLocations]);

  const locationByCode = useMemo(() => {
    const map = new Map<string, WarehouseLocation>();
    for (const loc of locations) {
      map.set(loc.code, loc);
    }
    return map;
  }, [locations]);

  const selectedLocation = locationByCode.get(selectedCode) ?? locations[0] ?? null;

  const applyOperationResult = (response: LoadUnloadResponse) => {
    setLocations((prev) =>
      prev.map((loc) => (loc.code === response.location.code ? response.location : loc))
    );
    setSummary(response.summary);
    setSelectedCode(response.location.code);
    setLastSyncedAt(new Date());
  };

  const handleLoadSuccess = (response: LoadUnloadResponse) => {
    setLoadModalOpen(false);
    applyOperationResult(response);
    showToast({
      type: "success",
      title: "Pallet Loaded",
      description: response.detail,
    });
  };

  const handleUnloadSuccess = (response: LoadUnloadResponse) => {
    setUnloadTarget(null);
    applyOperationResult(response);
    showToast({
      type: "success",
      title: "Pallet Unloaded",
      description: response.detail,
    });
  };

  const openLoadModalFor = (code?: string) => {
    setLoadInitialCode(code);
    setLoadModalOpen(true);
  };

  if (loading && locations.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-[520px] animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
        <div className="h-[520px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error && locations.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Unable to load warehouse map</h2>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={() => fetchLocations(false)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Status & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Occupancy
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold tabular-nums text-slate-900" data-testid="map-occupancy-pct">
                {summary ? `${summary.occupancy_percentage.toFixed(1)}%` : "0.0%"}
              </span>
              <span className="text-xs text-slate-500">of 24 storage bays</span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200" />

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-emerald-500" />
              <span className="font-semibold tabular-nums text-slate-900" data-testid="map-free-count">
                {summary?.free_count ?? 0}
              </span>
              <span className="text-xs text-slate-500">Free</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-rose-500" />
              <span className="font-semibold tabular-nums text-slate-900" data-testid="map-occupied-count">
                {summary?.occupied_count ?? 0}
              </span>
              <span className="text-xs text-slate-500">Occupied</span>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 md:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>
              Live Sync (3s)
              {lastSyncedAt ? ` · ${lastSyncedAt.toLocaleTimeString()}` : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchLocations(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Now
          </button>

          {canOperatePallets ? (
            <button
              type="button"
              onClick={() => openLoadModalFor(undefined)}
              data-testid="open-load-pallet-modal"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <PackagePlus className="h-4 w-4" />
              Load Pallet
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              <Eye className="h-3.5 w-3.5" />
              Read-Only Access
            </span>
          )}
        </div>
      </div>

      {/* Grid + Inspector Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 5x5 Warehouse Grid */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">5×5 Storage Matrix (A1–E5)</h2>
              <p className="text-xs text-slate-500">
                Select any location bay to inspect pallet metadata or trigger operations.
              </p>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-emerald-500 bg-emerald-100" />
                Empty
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-rose-500 bg-rose-100" />
                Occupied
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-dashed border-amber-500 bg-amber-100" />
                A1 Transfer Point
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[540px]">
              {/* Column headers */}
              <div className="mb-2 grid grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-2.5 text-center text-xs font-bold uppercase tracking-wider text-slate-400">
                <div />
                {COLUMNS.map((col) => (
                  <div key={col}>Col {col}</div>
                ))}
              </div>

              {/* Rows 1..5 */}
              <div className="space-y-2.5">
                {ROWS.map((row) => (
                  <div key={row} className="grid grid-cols-[28px_repeat(5,minmax(0,1fr))] items-stretch gap-2.5">
                    <div className="flex items-center justify-center text-xs font-bold text-slate-400">
                      {row}
                    </div>

                    {COLUMNS.map((col) => {
                      const code = `${col}${row}`;
                      const loc = locationByCode.get(code);
                      const isSelected = selectedLocation?.code === code;
                      const isTransfer = loc?.location_type === "TRANSFER_POINT" || code === "A1";
                      const isOccupied = loc?.status === "OCCUPIED";

                      let cardStyle =
                        "border-emerald-300 bg-emerald-50 text-emerald-950 hover:border-emerald-500 hover:bg-emerald-100/80";
                      if (isTransfer) {
                        cardStyle =
                          "transfer-stripes border-2 border-dashed border-amber-500 text-slate-900 hover:border-amber-600";
                      } else if (isOccupied) {
                        cardStyle =
                          "border-rose-300 bg-rose-50 text-rose-950 hover:border-rose-500 hover:bg-rose-100/80";
                      }

                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedCode(code)}
                          data-testid={`grid-cell-${code}`}
                          data-status={loc?.status ?? "UNKNOWN"}
                          className={`group relative flex min-h-[86px] flex-col justify-between rounded-xl border p-2.5 text-left transition-all ${cardStyle} ${
                            isSelected ? "ring-2 ring-blue-600 ring-offset-2" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold tracking-tight">
                              {code}
                            </span>
                            {isTransfer ? (
                              <span className="rounded bg-amber-200/90 px-1.5 py-0.5 text-[10px] font-bold text-amber-950">
                                TRANSFER
                              </span>
                            ) : isOccupied ? (
                              <span className="rounded bg-rose-200/80 px-1.5 py-0.5 text-[10px] font-bold text-rose-900">
                                OCCUPIED
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-200/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                                EMPTY
                              </span>
                            )}
                          </div>

                          {isTransfer ? (
                            <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-amber-900">
                              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">Transfer Point</span>
                            </div>
                          ) : isOccupied && loc?.active_pallet ? (
                            <div className="mt-1.5">
                              <div className="truncate font-mono text-xs font-bold text-rose-950">
                                {loc.active_pallet.pallet_number}
                              </div>
                              <div className="truncate text-[11px] text-rose-800/90">
                                {loc.active_pallet.item_name} ({loc.active_pallet.quantity})
                              </div>
                            </div>
                          ) : (
                            <div className="mt-2 text-[11px] font-medium text-emerald-700/90">
                              Available bay
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Location / Pallet Detail Side Panel */}
        <aside
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4"
          data-testid="location-detail-panel"
        >
          {selectedLocation ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Selected Bay
                  </div>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="font-mono text-2xl font-bold text-slate-900">
                      {selectedLocation.code}
                    </span>
                    {selectedLocation.location_type === "TRANSFER_POINT" ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        Transfer Point
                      </span>
                    ) : selectedLocation.status === "OCCUPIED" ? (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                        Occupied
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        Empty
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  Col {selectedLocation.column} · Row {selectedLocation.row}
                </div>
              </div>

              {selectedLocation.location_type === "TRANSFER_POINT" ? (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                  <div className="flex items-center gap-2 font-bold">
                    <ArrowRightLeft className="h-4 w-4 text-amber-700" />
                    Inbound / Outbound Transfer Point
                  </div>
                  <p className="leading-relaxed text-amber-900">
                    Location <strong>A1</strong> serves exclusively as the transient shuttle transfer
                    point. Pallets cannot be stored at A1, and unloading a storage bay requires no
                    separate step to clear A1.
                  </p>
                </div>
              ) : selectedLocation.status === "OCCUPIED" && selectedLocation.active_pallet ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Pallet Number</span>
                      <span
                        className="font-mono text-sm font-bold text-slate-900"
                        data-testid="detail-pallet-number"
                      >
                        {selectedLocation.active_pallet.pallet_number}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Barcode</span>
                      <span
                        className="font-mono text-xs font-medium text-slate-800"
                        data-testid="detail-barcode"
                      >
                        {selectedLocation.active_pallet.barcode}
                      </span>
                    </div>
                    <div className="mt-2.5 border-t border-slate-200 pt-2.5">
                      <span className="text-xs font-semibold text-slate-500">Item / Product</span>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900" data-testid="detail-item-name">
                        {selectedLocation.active_pallet.item_name}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Quantity</span>
                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        {selectedLocation.active_pallet.quantity} units
                      </span>
                    </div>
                    {selectedLocation.active_pallet.notes && (
                      <div className="mt-2.5 border-t border-slate-200 pt-2.5">
                        <span className="text-xs font-semibold text-slate-500">Notes</span>
                        <p className="mt-0.5 text-xs text-slate-700">
                          {selectedLocation.active_pallet.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Loaded by{" "}
                        <strong className="text-slate-700">
                          {selectedLocation.active_pallet.loaded_by_username || "system"}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {new Date(selectedLocation.active_pallet.loaded_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {canOperatePallets && (
                    <button
                      type="button"
                      onClick={() => setUnloadTarget(selectedLocation)}
                      data-testid="unload-pallet-button"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
                    >
                      <PackageMinus className="h-4 w-4" />
                      Unload Pallet from {selectedLocation.code}
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
                    <div className="flex items-center gap-2 font-bold">
                      <Box className="h-4 w-4 text-emerald-700" />
                      Bay Ready for Storage
                    </div>
                    <p className="mt-1 leading-relaxed text-emerald-800">
                      Location <strong>{selectedLocation.code}</strong> is empty and ready to accept
                      one pallet (max capacity: 1 pallet).
                    </p>
                  </div>

                  {canOperatePallets && (
                    <button
                      type="button"
                      onClick={() => openLoadModalFor(selectedLocation.code)}
                      data-testid="load-into-selected-button"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
                    >
                      <PackagePlus className="h-4 w-4" />
                      Load Pallet into {selectedLocation.code}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a warehouse location to inspect details.</p>
          )}
        </aside>
      </div>

      <LoadPalletModal
        isOpen={loadModalOpen}
        locations={locations}
        initialLocationCode={loadInitialCode}
        onClose={() => setLoadModalOpen(false)}
        onSuccess={handleLoadSuccess}
      />

      <UnloadConfirmModal
        location={unloadTarget}
        onClose={() => setUnloadTarget(null)}
        onSuccess={handleUnloadSuccess}
      />
    </div>
  );
}
