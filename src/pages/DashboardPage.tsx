import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Bot,
  Box,
  CheckCircle2,
  Clock,
  Layers,
  Package,
  RefreshCw,
  TrendingUp,
  User as UserIcon,
} from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { ShuttleStatusBadge } from "../components/RoleBadge";
import { FreeCapacityTrendChart, OccupancyTrendChart } from "../components/TrendCharts";
import { useAuth } from "../context/AuthContext";
import type { DashboardStats, Shuttle, WarehouseLocation } from "../types/wms";

const COLUMNS = ["A", "B", "C", "D", "E"] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

function LiveTimestamp() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <span className="font-mono text-xs font-medium tabular-nums text-slate-600">
      {now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} ·{" "}
      {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
    </span>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function OperationalStatusLine({ pct, occupied, total }: { pct: number; occupied: number; total: number }) {
  if (pct >= 90) {
    return (
      <span className="inline-flex items-center gap-2 text-sm font-medium text-rose-700">
        <span className="h-2 w-2 rounded-full bg-rose-500 status-pulse" />
        High capacity alert — {occupied} of {total} bays occupied. Consider outbound dispatch.
      </span>
    );
  }
  if (pct >= 70) {
    return (
      <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-700">
        <span className="h-2 w-2 rounded-full bg-amber-500 status-pulse" />
        Elevated utilization — {total - occupied} open storage bays remaining.
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
      <span className="h-2 w-2 rounded-full bg-emerald-500 status-pulse" />
      Warehouse operations are running smoothly.
    </span>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>("A2");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (isBackground = false) => {
    if (!isBackground) setRefreshing(true);
    try {
      const [dashData, locData, shuttleData] = await Promise.all([
        wmsApi.getDashboard(),
        wmsApi.getLocations(),
        wmsApi.getShuttles(),
      ]);
      setStats(dashData);
      setLocations(locData.locations);
      setShuttles(shuttleData);
      setError(null);
    } catch (err) {
      if (!isBackground) {
        setError(err instanceof ApiError ? err.message : "Failed to load dashboard metrics.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(false);
    const interval = window.setInterval(() => fetchDashboard(true), 4000);
    return () => window.clearInterval(interval);
  }, [fetchDashboard]);

  const locationByCode = useMemo(() => {
    const map = new Map<string, WarehouseLocation>();
    for (const loc of locations) {
      map.set(loc.code, loc);
    }
    return map;
  }, [locations]);

  const storageSlots = useMemo(
    () => locations.filter((l) => l.location_type === "STORAGE"),
    [locations]
  );

  const selectedLocation = locationByCode.get(selectedCode) ?? locations[0] ?? null;

  if (loading && !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 rounded-2xl bg-white/80 border border-[#E5E1D8]" />
        <div className="h-32 rounded-2xl bg-white/80 border border-[#E5E1D8]" />
        <div className="h-[460px] rounded-2xl bg-white/80 border border-[#E5E1D8]" />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="wms-surface rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <button
          type="button"
          onClick={() => fetchDashboard(false)}
          className="wms-btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const pct = stats.occupancy_percentage;
  const utilAccent = pct >= 90 ? "#DC2626" : pct >= 70 ? "#D97706" : "#3B5BDB";

  return (
    <div className="space-y-6">
      {/* Editorial Command Welcome Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E1D8] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
            <span className="font-semibold uppercase tracking-widest text-slate-400">
              {getGreeting()}
            </span>
            <span className="text-slate-300">/</span>
            <LiveTimestamp />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            {user?.full_name || user?.username || "Warehouse Operator"}
          </h2>
          <OperationalStatusLine
            pct={pct}
            occupied={stats.total_occupied_locations}
            total={stats.total_storage_locations}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchDashboard(false)}
            disabled={refreshing}
            className="wms-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            to="/warehouse"
            className="wms-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Floor Control
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Asymmetric Compact Overview Strip (Distinct Visual Hierarchy, No Cookie-Cutter Cards) */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Hero Utilization Gauge + 24-Bay Segmented Bar */}
        <div className="min-w-0 rounded-2xl bg-[#0E1118] p-5 text-white shadow-sm ring-1 ring-black/5 xl:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#919EB6]">
                Warehouse Utilization
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="kpi-hero text-white" data-testid="kpi-occupancy-pct">
                  {pct.toFixed(1)}%
                </span>
                <span className="text-xs font-medium text-[#919EB6]">
                  {stats.total_occupied_locations} / {stats.total_storage_locations} bays active
                </span>
              </div>
            </div>
            <span
              className="rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: "rgba(255,255,255,0.08)",
                color: pct >= 90 ? "#FCA5A5" : pct >= 70 ? "#FDE68A" : "#93C5FD",
              }}
            >
              {pct >= 90 ? "CRITICAL" : pct >= 70 ? "ELEVATED" : "NOMINAL"}
            </span>
          </div>

          {/* 24-Bay Precision Segmented Capacity Bar */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[#697794]">
              <span>Bay-by-bay capacity allocation (B1–E5)</span>
              <span className="font-mono">{stats.total_free_locations} free</span>
            </div>
            <div className="grid grid-cols-12 gap-1 sm:grid-cols-24">
              {(storageSlots.length === 24
                ? storageSlots
                : Array.from({ length: 24 }, (_, idx) => ({
                    code: `S${idx}`,
                    status: idx < stats.total_occupied_locations ? "OCCUPIED" : "EMPTY",
                  }))
              ).map((slot) => (
                <div
                  key={slot.code}
                  title={typeof slot.code === "string" ? `${slot.code}: ${slot.status}` : undefined}
                  className="h-2.5 rounded-[3px] transition-colors duration-300"
                  style={{
                    backgroundColor:
                      slot.status === "OCCUPIED" ? utilAccent : "rgba(255, 255, 255, 0.14)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 4 Distinct Key Metrics in a Clean Architectural Grid */}
        <div className="wms-surface grid min-w-0 grid-cols-2 divide-y divide-[#ECE9E1] overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0 xl:col-span-7">
          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Capacity
              </span>
              <Layers className="h-4 w-4 text-slate-300" />
            </div>
            <div className="mt-3">
              <div className="kpi-number text-slate-900" data-testid="kpi-total-locations">
                {stats.total_storage_locations}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">Storage bays + A1 transfer</p>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-[#FFF9F9] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-700/80">
                Occupied
              </span>
              <Package className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-3">
              <div className="kpi-number text-rose-600" data-testid="kpi-occupied">
                {stats.total_occupied_locations}
              </div>
              <p className="mt-1.5 text-[11px] text-rose-700/75">Bays holding pallets</p>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-[#F4FBF6] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700/80">
                Available
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-3">
              <div className="kpi-number text-emerald-600" data-testid="kpi-free">
                {stats.total_free_locations}
              </div>
              <p className="mt-1.5 text-[11px] text-emerald-700/80">Ready for intake</p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700/80">
                Pallets
              </span>
              <Activity className="h-4 w-4 text-[#3B5BDB]" />
            </div>
            <div className="mt-3">
              <div className="kpi-number text-[#3B5BDB]" data-testid="kpi-total-pallets">
                {stats.total_pallets_in_warehouse}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {stats.total_units_in_warehouse.toLocaleString()} item units
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* THE CENTERPIECE — Live 5x5 Warehouse Overview & Inspector */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="wms-surface min-w-0 rounded-2xl p-5 sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Live Warehouse Floor Matrix (5×5)
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 status-pulse" />
                  SYNC 4S
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Click any slot to inspect live pallet payload and bay origin.
              </p>
            </div>

            {/* Clean Architectural Legend */}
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
                A1 Transfer
              </span>
            </div>
          </div>

          <div className="overflow-x-auto thin-scroll pb-1">
            <div className="min-w-[460px]">
              {/* Column Axis Headers */}
              <div className="mb-2 grid grid-cols-[24px_repeat(5,minmax(0,1fr))] gap-2 text-center">
                <div />
                {COLUMNS.map((col) => (
                  <div
                    key={col}
                    className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400"
                  >
                    Aisle {col}
                  </div>
                ))}
              </div>

              {/* 5x5 Matrix */}
              <div className="space-y-2">
                {ROWS.map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[24px_repeat(5,minmax(0,1fr))] items-stretch gap-2"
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
                          data-testid={`dash-grid-cell-${code}`}
                          className={`bay-cell flex min-h-[78px] flex-col justify-between rounded-xl p-2.5 text-left ${stateClass} ${
                            isSelected ? "bay-cell-selected" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold tracking-tight">
                              {code}
                            </span>
                            {isTransfer ? (
                              <span className="rounded bg-amber-200/80 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-950">
                                GATE
                              </span>
                            ) : isOccupied ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                            )}
                          </div>

                          {isTransfer ? (
                            <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-amber-900">
                              <ArrowRightLeft className="h-3 w-3 shrink-0" />
                              <span className="truncate">Transfer</span>
                            </div>
                          ) : isOccupied && loc?.active_pallet ? (
                            <div className="mt-1.5">
                              <div className="truncate font-mono text-[10px] font-bold text-rose-950">
                                {loc.active_pallet.pallet_number}
                              </div>
                              <div className="truncate text-[10px] text-rose-800/85">
                                {loc.active_pallet.item_name}
                              </div>
                            </div>
                          ) : (
                            <div className="mt-1.5 font-mono text-[10px] font-medium text-emerald-700/80">
                              OPEN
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
        </div>

        {/* Centerpiece Right Inspector + Fleet Snapshot */}
        <aside className="wms-surface flex min-w-0 flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b border-[#ECE9E1] pb-4">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Selected Bay Inspector
                </div>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="font-mono text-2xl font-bold text-slate-900">
                    {selectedLocation?.code ?? "A2"}
                  </span>
                  {selectedLocation?.location_type === "TRANSFER_POINT" ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Transfer Point
                    </span>
                  ) : selectedLocation?.status === "OCCUPIED" ? (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                      Occupied
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      Empty
                    </span>
                  )}
                </div>
              </div>
              {selectedLocation && (
                <span className="rounded-lg border border-[#E5E1D8] bg-[#F7F6F3] px-2 py-1 font-mono text-[11px] font-medium text-slate-600">
                  {selectedLocation.column}·{selectedLocation.row}
                </span>
              )}
            </div>

            {selectedLocation?.location_type === "TRANSFER_POINT" ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <ArrowRightLeft className="h-4 w-4 text-amber-700" />
                  Inbound / Outbound Transfer Gate
                </div>
                <p className="mt-1.5 leading-relaxed text-amber-900">
                  All pallets route transiently through Bay A1. Storage is prohibited at the transfer
                  gate.
                </p>
              </div>
            ) : selectedLocation?.status === "OCCUPIED" && selectedLocation.active_pallet ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#ECE9E1] bg-[#FAF9F6] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-400">Pallet #</span>
                    <span className="font-mono font-bold text-slate-900">
                      {selectedLocation.active_pallet.pallet_number}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-400">Barcode</span>
                    <span className="font-mono font-medium text-slate-700">
                      {selectedLocation.active_pallet.barcode}
                    </span>
                  </div>
                  <div className="border-t border-[#ECE9E1] pt-2">
                    <span className="font-medium text-slate-400">Item / Product</span>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {selectedLocation.active_pallet.item_name}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECE9E1] pt-2">
                    <span className="font-medium text-slate-400">Quantity</span>
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {selectedLocation.active_pallet.quantity.toLocaleString()} units
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] text-slate-500">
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
                    <span>{new Date(selectedLocation.active_pallet.loaded_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-bold">
                  <Box className="h-4 w-4 text-emerald-700" />
                  Storage Bay Available
                </div>
                <p className="mt-1.5 leading-relaxed text-emerald-800">
                  Bay <strong>{selectedLocation?.code}</strong> is open and ready to accept one
                  inbound pallet.
                </p>
              </div>
            )}

            <Link
              to="/warehouse"
              className="wms-btn-ghost flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Manage in Full Floor Map
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Embedded Shuttle Fleet Summary */}
          <div className="mt-5 border-t border-[#ECE9E1] pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Bot className="h-3.5 w-3.5" />
                Shuttle Fleet
              </span>
              <Link
                to="/shuttle"
                className="text-[11px] font-semibold text-[#3B5BDB] hover:underline"
              >
                Console →
              </Link>
            </div>
            {shuttles.length === 0 ? (
              <p className="text-xs text-slate-400">No shuttles reported.</p>
            ) : (
              <div className="space-y-2">
                {shuttles.slice(0, 2).map((sh) => (
                  <div
                    key={sh.id}
                    className="flex items-center justify-between rounded-xl border border-[#ECE9E1] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-slate-900">{sh.shuttle_id}</span>
                      <ShuttleStatusBadge status={sh.status} />
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-slate-600">
                      <span>Bay {sh.current_location}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-900">{sh.battery_percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </section>

      {/* 7-Day Historical Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="wms-surface min-w-0 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day Occupancy Trend</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Daily utilization percentage across 24 storage bays
              </p>
            </div>
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#3B5BDB]">
              % Occupied
            </span>
          </div>
          <OccupancyTrendChart data={stats.history} />
        </section>

        <section className="wms-surface min-w-0 rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day Free Capacity Trend</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Available green storage locations per day
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              Free Bays
            </span>
          </div>
          <FreeCapacityTrendChart data={stats.history} />
        </section>
      </div>

      {/* Methodology Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] px-4 py-3 text-xs text-slate-600">
        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5BDB]" />
        <span>
          <strong className="text-slate-800">7-Day Calculation Method:</strong>{" "}
          {stats.history_methodology}
        </span>
      </div>

      {/* Recent Activity & Active Pallet Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="wms-surface min-w-0 overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[#ECE9E1] px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Load / Unload Activities</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Latest stock movements recorded in the audit log
              </p>
            </div>
            <span className="rounded-full border border-[#E5E1D8] bg-[#F7F6F3] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600">
              {stats.recent_activities.length}
            </span>
          </div>
          {stats.recent_activities.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No operations recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto thin-scroll">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#ECE9E1] bg-[#FAF9F6] text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-3 py-3">Pallet</th>
                    <th className="px-3 py-3">Bay</th>
                    <th className="px-3 py-3">Item (Qty)</th>
                    <th className="px-4 py-3 text-right">Operator / Time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_activities.map((tx) => (
                    <tr key={tx.id} className="wms-table-row">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {tx.action === "LOAD" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#3B5BDB]">
                            <ArrowDownLeft className="h-3 w-3" />
                            LOAD
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                            <ArrowUpRight className="h-3 w-3" />
                            UNLOAD
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono font-semibold text-slate-900">
                        {tx.pallet_number}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                          {tx.location_code}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        <div className="max-w-[140px] truncate font-medium">{tx.item_name}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          Qty: {tx.quantity}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-right">
                        <div className="font-medium text-slate-700">
                          {tx.performed_by_username || "—"}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {new Date(tx.created_at).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="wms-surface min-w-0 overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[#ECE9E1] px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Active Pallet Summary</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Currently stored inventory ({stats.pallet_summary.length} pallets)
              </p>
            </div>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-700">
              {stats.pallet_summary.length}/{stats.total_storage_locations}
            </span>
          </div>
          {stats.pallet_summary.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              All 24 storage bays are currently empty.
            </div>
          ) : (
            <div className="overflow-x-auto thin-scroll">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#ECE9E1] bg-[#FAF9F6] text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Bay</th>
                    <th className="px-4 py-3">Pallet #</th>
                    <th className="px-4 py-3">Barcode</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.pallet_summary.map((pallet) => (
                    <tr key={pallet.id} className="wms-table-row">
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-700">
                          {pallet.location_code}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {pallet.pallet_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">{pallet.barcode}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{pallet.item_name}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                        {pallet.quantity.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
