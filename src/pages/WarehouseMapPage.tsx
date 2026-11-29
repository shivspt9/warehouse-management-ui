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
  Search,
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

type BayFilter = "ALL" | "EMPTY" | "OCCUPIED";

export function WarehouseMapPage() {
  const { canOperatePallets } = useAuth();
  const { showToast } = useToast();

  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [summary, setSummary] = useState<WarehouseSummary | null>(null);
  const [selectedCode, setSelectedCode] = useState<string>("A2");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bayFilter, setBayFilter] = useState<BayFilter>("ALL");
  const [baySearch, setBaySearch] = useState("");

  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [loadInitialCode, setLoadInitialCode] = useState<string | undefined>(undefined);
  const [unloadTarget, setUnloadTarget] = useState<WarehouseLocation | null>(null);

  const fetchLocations = useCallback(async (isBackground = false) => {
    if (!isBackground) setRefreshing(true);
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
      setRefreshing(false);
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
    showToast({ type: "success", title: "Pallet Loaded", description: response.detail });
  };

  const handleUnloadSuccess = (response: LoadUnloadResponse) => {
    setUnloadTarget(null);
    applyOperationResult(response);
    showToast({ type: "success", title: "Pallet Unloaded", description: response.detail });
  };

  const openLoadModalFor = (code?: string) => {
    setLoadInitialCode(code);
    setLoadModalOpen(true);
  };

  if (loading && locations.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-[560px] animate-pulse rounded-2xl border border-[#E5E1D8] bg-white lg:col-span-8" />
        <div className="h-[560px] animate-pulse rounded-2xl border border-[#E5E1D8] bg-white lg:col-span-4" />
      </div>
    );
  }

  if (error && locations.length === 0) {
    return (
      <div className="wms-surface rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Unable to load warehouse map</h2>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <button
          type="button"
          onClick={() => fetchLocations(false)}
          className="wms-btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const pct = summary?.occupancy_percentage ?? 0;
  const utilColor = pct >= 90 ? "#DC2626" : pct >= 70 ? "#D97706" : "#3B5BDB";
  const normalizedQuery = baySearch.trim().toLowerCase();

  return (
    <div className="space-y-5">
      {/* Operational Status & Primary Action Bar */}
      <div className="wms-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Occupancy
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span
                className="text-xl font-extrabold tabular-nums tracking-tight text-slate-900 sm:text-2xl"
                data-testid="map-occupancy-pct"
              >
                {summary ? `${pct.toFixed(1)}%` : "0.0%"}
              </span>
              <span className="text-xs text-slate-500">of 24 bays</span>
            </div>
          </div>

          <div className="hidden h-8 w-px bg-[#ECE9E1] sm:block" />

          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              <span
                className="font-mono text-sm font-bold tabular-nums text-slate-900"
                data-testid="map-free-count"
              >
                {summary?.free_count ?? 0}
              </span>
              <span className="text-xs text-slate-500">Free</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              <span
                className="font-mono text-sm font-bold tabular-nums text-slate-900"
                data-testid="map-occupied-count"
              >
                {summary?.occupied_count ?? 0}
              </span>
              <span className="text-xs text-slate-500">Occupied</span>
            </div>
          </div>

          <div className="hidden items-center xl:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ECE9E1]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, pct)}%`, backgroundColor: utilColor }}
              />
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1 font-mono text-[10px] text-slate-600 md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 status-pulse" />
            <span>
              LIVE 3S
              {lastSyncedAt
                ? ` · ${lastSyncedAt.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}`
                : ""}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => fetchLocations(false)}
            disabled={refreshing}
            className="wms-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Sync Now
          </button>

          {canOperatePallets ? (
            <button
              type="button"
              onClick={() => openLoadModalFor(undefined)}
              data-testid="open-load-pallet-modal"
              className="wms-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <PackagePlus className="h-4 w-4" />
              Load Pallet
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              <Eye className="h-3.5 w-3.5" />
              Read-Only Access
            </span>
          )}
        </div>
      </div>

      {/* 5x5 Floor Matrix + Sticky Bay Inspector */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section className="wms-surface min-w-0 rounded-2xl p-4 sm:p-6 lg:col-span-8">
          {/* Matrix Toolbar: Title, Quick Filter, Search & Legend */}
          <div className="mb-5 space-y-3 border-b border-[#ECE9E1] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  5×5 Storage Matrix (A1–E5)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select any bay to inspect pallet metadata or trigger load/unload operations.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs border border-emerald-500 bg-emerald-100" />
                  Empty
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs border border-rose-500 bg-rose-100" />
                  Occupied
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs border border-dashed border-amber-500 bg-amber-100" />
                  A1 Transfer Point
                </span>
              </div>
            </div>

            {/* Interactive Bay Filter & Search */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] p-0.5 text-[11px] font-semibold">
                {(
                  [
                    { key: "ALL", label: "All Bays (25)" },
                    { key: "EMPTY", label: `Empty (${summary?.free_count ?? 0})` },
                    { key: "OCCUPIED", label: `Occupied (${summary?.occupied_count ?? 0})` },
                  ] as const
                ).map((tab) => {
                  const active = bayFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setBayFilter(tab.key)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        active
                          ? "bg-white text-slate-900 shadow-2xs ring-1 ring-[#E5E1D8]"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={baySearch}
                  onChange={(e) => setBaySearch(e.target.value)}
                  placeholder="Highlight bay, pallet, item…"
                  className="wms-input w-full rounded-xl py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto thin-scroll pb-1">
            <div className="min-w-[480px]">
              {/* Column Axis Headers */}
              <div className="mb-2.5 grid grid-cols-[26px_repeat(5,minmax(0,1fr))] gap-2.5 text-center">
                <div />
                {COLUMNS.map((col) => (
                  <div
                    key={col}
                    className="font-mono text-[11px] font-bold uppercase tracking-widest text-slate-400"
                  >
                    Col {col}
                  </div>
                ))}
              </div>

              {/* Rows 1..5 */}
              <div className="space-y-2.5">
                {ROWS.map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[26px_repeat(5,minmax(0,1fr))] items-stretch gap-2.5"
                  >
                    <div className="flex items-center justify-center font-mono text-[11px] font-bold text-slate-400">
                      {row}
                    </div>

                    {COLUMNS.map((col) => {
                      const code = `${col}${row}`;
                      const loc = locationByCode.get(code);
                      const isSelected = selectedLocation?.code === code;
                      const isTransfer = loc?.location_type === "TRANSFER_POINT" || code === "A1";
                      const isOccupied = loc?.status === "OCCUPIED";

                      const matchesFilter =
                        bayFilter === "ALL" ||
                        (bayFilter === "EMPTY" && !isTransfer && !isOccupied) ||
                        (bayFilter === "OCCUPIED" && isOccupied);

                      const matchesSearch =
                        !normalizedQuery ||
                        code.toLowerCase().includes(normalizedQuery) ||
                        loc?.active_pallet?.pallet_number.toLowerCase().includes(normalizedQuery) ||
                        loc?.active_pallet?.barcode.toLowerCase().includes(normalizedQuery) ||
                        loc?.active_pallet?.item_name.toLowerCase().includes(normalizedQuery);

                      const dimmed = !matchesFilter || !matchesSearch;

                      const stateClass = isTransfer
                        ? "bay-cell-transfer transfer-stripes"
                        : isOccupied
                        ? "bay-cell-occupied"
                        : "bay-cell-empty";

                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedCode(code)}
                          data-testid={`grid-cell-${code}`}
                          data-status={loc?.status ?? "UNKNOWN"}
                          className={`bay-cell group relative flex min-h-[92px] flex-col justify-between rounded-xl p-2.5 text-left ${stateClass} ${
                            isSelected ? "bay-cell-selected" : ""
                          } ${dimmed ? "opacity-30" : "opacity-100"}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold tracking-tight">
                              {code}
                            </span>
                            {isTransfer ? (
                              <span className="rounded bg-amber-200/90 px-1 py-0.5 font-mono text-[8.5px] font-bold leading-none tracking-wider text-amber-950">
                                TRANSFER
                              </span>
                            ) : isOccupied ? (
                              <span className="rounded bg-rose-200/80 px-1 py-0.5 font-mono text-[8.5px] font-bold leading-none tracking-wider text-rose-900">
                                OCCUPIED
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-200/75 px-1 py-0.5 font-mono text-[8.5px] font-bold leading-none tracking-wider text-emerald-900">
                                EMPTY
                              </span>
                            )}
                          </div>

                          {isTransfer ? (
                            <div className="mt-2 flex items-center gap-1 text-[10.5px] font-semibold text-amber-900">
                              <ArrowRightLeft className="h-3 w-3 shrink-0" />
                              <span className="truncate">Transfer Bay</span>
                            </div>
                          ) : isOccupied && loc?.active_pallet ? (
                            <div className="mt-1.5">
                              <div className="truncate font-mono text-[11px] font-bold text-rose-950">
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

        {/* Sticky Bay & Pallet Inspector Panel */}
        <aside
          className="wms-surface min-w-0 rounded-2xl p-5 lg:sticky lg:top-20 lg:col-span-4"
          data-testid="location-detail-panel"
        >
          {selectedLocation ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-[#ECE9E1] pb-4">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Selected Bay
                  </div>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="font-mono text-3xl font-extrabold tracking-tight text-slate-900">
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
                <div className="rounded-lg border border-[#E5E1D8] bg-[#F7F6F3] px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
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
                  <div className="rounded-xl border border-[#ECE9E1] bg-[#FAF9F6] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Pallet Number
                      </span>
                      <span
                        className="font-mono text-sm font-bold text-slate-900"
                        data-testid="detail-pallet-number"
                      >
                        {selectedLocation.active_pallet.pallet_number}
                      </span>
                    </div>
                    <div className="h-px bg-[#ECE9E1]" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">Barcode</span>
                      <span
                        className="font-mono text-xs font-medium text-slate-800"
                        data-testid="detail-barcode"
                      >
                        {selectedLocation.active_pallet.barcode}
                      </span>
                    </div>
                    <div className="h-px bg-[#ECE9E1]" />
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Item / Product
                      </span>
                      <p
                        className="mt-0.5 text-sm font-semibold text-slate-900"
                        data-testid="detail-item-name"
                      >
                        {selectedLocation.active_pallet.item_name}
                      </p>
                    </div>
                    <div className="h-px bg-[#ECE9E1]" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">Quantity</span>
                      <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                        {selectedLocation.active_pallet.quantity.toLocaleString()} units
                      </span>
                    </div>
                    {selectedLocation.active_pallet.notes && (
                      <>
                        <div className="h-px bg-[#ECE9E1]" />
                        <div>
                          <span className="text-[11px] font-semibold text-slate-400">Notes</span>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {selectedLocation.active_pallet.notes}
                          </p>
                        </div>
                      </>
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
                    <p className="mt-1.5 leading-relaxed text-emerald-800">
                      Location <strong>{selectedLocation.code}</strong> is empty and ready to accept
                      one pallet (max capacity: 1 pallet).
                    </p>
                  </div>

                  {canOperatePallets && (
                    <button
                      type="button"
                      onClick={() => openLoadModalFor(selectedLocation.code)}
                      data-testid="load-into-selected-button"
                      className="wms-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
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
