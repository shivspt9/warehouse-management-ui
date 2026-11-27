import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Info,
  Layers,
  Package,
  RefreshCw,
} from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { FreeCapacityTrendChart, OccupancyTrendChart } from "../components/TrendCharts";
import type { DashboardStats } from "../types/wms";

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (isBackground = false) => {
    if (!isBackground) setRefreshing(true);
    try {
      const data = await wmsApi.getDashboard();
      setStats(data);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load dashboard metrics.");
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

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={() => fetchDashboard(false)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          <span>Real-time warehouse analytics · Auto-syncs every 4s</span>
        </div>
        <button
          type="button"
          onClick={() => fetchDashboard(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Storage Locations
            </span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900" data-testid="kpi-total-locations">
            {stats.total_storage_locations}
          </div>
          <p className="mt-1 text-xs text-slate-500">+ 1 Transfer Point (A1)</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Occupied Locations
            </span>
            <Boxes className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-rose-600" data-testid="kpi-occupied">
            {stats.total_occupied_locations}
          </div>
          <p className="mt-1 text-xs text-slate-500">Active storage bays filled</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Free Locations
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-emerald-600" data-testid="kpi-free">
            {stats.total_free_locations}
          </div>
          <p className="mt-1 text-xs text-slate-500">Available for inbound pallets</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Occupancy Rate
            </span>
            <Activity className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900" data-testid="kpi-occupancy-pct">
            {stats.occupancy_percentage.toFixed(1)}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${Math.min(100, stats.occupancy_percentage)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Pallets
            </span>
            <Package className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900" data-testid="kpi-total-pallets">
            {stats.total_pallets_in_warehouse}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {stats.total_units_in_warehouse.toLocaleString()} total item units
          </p>
        </div>
      </div>

      {/* 7-Day Historical Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">7-Day Occupancy Trend</h2>
              <p className="text-xs text-slate-500">Daily utilization percentage across 24 storage bays</p>
            </div>
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              % Occupied
            </span>
          </div>
          <OccupancyTrendChart data={stats.history} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">7-Day Free Capacity Trend</h2>
              <p className="text-xs text-slate-500">Available green storage locations per day</p>
            </div>
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Free Bays
            </span>
          </div>
          <FreeCapacityTrendChart data={stats.history} />
        </section>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          <strong className="text-slate-800">7-Day Calculation Method:</strong>{" "}
          {stats.history_methodology}
        </span>
      </div>

      {/* Recent Activity & Active Pallet Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Load / Unload Activities</h2>
            <p className="text-xs text-slate-500">Latest stock movements recorded in the audit log</p>
          </div>
          {stats.recent_activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No operations recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Pallet</th>
                    <th className="px-4 py-3 font-semibold">Bay</th>
                    <th className="px-4 py-3 font-semibold">Item (Qty)</th>
                    <th className="px-4 py-3 font-semibold">Operator</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recent_activities.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        {tx.action === "LOAD" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                            <ArrowDownLeft className="h-3 w-3" />
                            LOAD
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                            <ArrowUpRight className="h-3 w-3" />
                            UNLOAD
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">
                        {tx.pallet_number}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{tx.location_code}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <div className="max-w-[160px] truncate">{tx.item_name}</div>
                        <div className="text-[11px] text-slate-400">Qty: {tx.quantity}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{tx.performed_by_username || "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Active Pallet Summary</h2>
            <p className="text-xs text-slate-500">
              Currently stored inventory ({stats.pallet_summary.length} pallets)
            </p>
          </div>
          {stats.pallet_summary.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All 24 storage bays are currently empty.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Bay</th>
                    <th className="px-4 py-3 font-semibold">Pallet #</th>
                    <th className="px-4 py-3 font-semibold">Barcode</th>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 text-right font-semibold">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.pallet_summary.map((pallet) => (
                    <tr key={pallet.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-rose-50 px-2 py-0.5 font-mono font-bold text-rose-700">
                          {pallet.location_code}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {pallet.pallet_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">{pallet.barcode}</td>
                      <td className="px-4 py-3 text-slate-700">{pallet.item_name}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {pallet.quantity}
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
