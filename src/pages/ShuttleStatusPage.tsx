import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  Bot,
  Clock,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { ShuttleStatusBadge } from "../components/RoleBadge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { Shuttle, ShuttleStatus } from "../types/wms";

const ALL_GRID_CODES = ["A", "B", "C", "D", "E"].flatMap((col) =>
  [1, 2, 3, 4, 5].map((row) => `${col}${row}`)
);

function BatteryBar({ pct }: { pct: number }) {
  const color = pct >= 60 ? "#16A34A" : pct >= 25 ? "#D97706" : "#DC2626";
  const Icon = pct >= 60 ? BatteryFull : pct >= 25 ? BatteryCharging : BatteryLow;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
          <Icon className="h-4 w-4" style={{ color }} />
          Battery Level
        </span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>
          {pct}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECE9E1]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function ShuttleStatusPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingShuttle, setEditingShuttle] = useState<Shuttle | null>(null);
  const [editStatus, setEditStatus] = useState<ShuttleStatus>("IDLE");
  const [editBattery, setEditBattery] = useState("100");
  const [editLocation, setEditLocation] = useState("A1");
  const [saving, setSaving] = useState(false);

  const fetchShuttles = useCallback(async (isBackground = false) => {
    if (!isBackground) setRefreshing(true);
    try {
      const data = await wmsApi.getShuttles();
      setShuttles(data);
      setError(null);
    } catch (err) {
      if (!isBackground) {
        setError(err instanceof ApiError ? err.message : "Failed to load shuttle telemetry.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchShuttles(false);
    const interval = window.setInterval(() => fetchShuttles(true), 5000);
    return () => window.clearInterval(interval);
  }, [fetchShuttles]);

  const openEditModal = (shuttle: Shuttle) => {
    setEditingShuttle(shuttle);
    setEditStatus(shuttle.status);
    setEditBattery(String(shuttle.battery_percentage));
    setEditLocation(shuttle.current_location);
  };

  const handleSaveTelemetry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShuttle) return;
    const battery = Number(editBattery);
    if (!Number.isInteger(battery) || battery < 0 || battery > 100) {
      showToast({ type: "error", title: "Invalid Battery", description: "Battery must be 0–100." });
      return;
    }
    setSaving(true);
    try {
      const updated = await wmsApi.updateShuttle(editingShuttle.id, {
        status: editStatus,
        battery_percentage: battery,
        current_location: editLocation,
      });
      setShuttles((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingShuttle(null);
      showToast({
        type: "success",
        title: "Shuttle Updated",
        description: `${updated.shuttle_id} telemetry saved.`,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Update Failed",
        description: err instanceof ApiError ? err.message : "Could not update shuttle.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading && shuttles.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-52 animate-pulse rounded-2xl border border-[#E5E1D8] bg-white"
          />
        ))}
      </div>
    );
  }

  if (error && shuttles.length === 0) {
    return (
      <div className="wms-surface rounded-2xl p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-3 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={() => fetchShuttles(false)}
          className="wms-btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 status-pulse" />
          <span>Database-persisted fleet telemetry · Auto-syncs every 5s</span>
        </div>
        <button
          type="button"
          onClick={() => fetchShuttles(false)}
          disabled={refreshing}
          className="wms-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Status
        </button>
      </div>

      {/* Shuttle Fleet Cards */}
      {shuttles.length === 0 ? (
        <div className="wms-surface rounded-2xl p-12 text-center text-sm text-slate-400">
          No automated shuttles registered in the database.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {shuttles.map((shuttle) => {
            const isActive = shuttle.status === "ACTIVE";
            const badgeBg =
              shuttle.status === "ACTIVE"
                ? "bg-emerald-600"
                : shuttle.status === "CHARGING"
                ? "bg-amber-600"
                : shuttle.status === "MAINTENANCE"
                ? "bg-rose-600"
                : "bg-[#161B26]";

            return (
              <div
                key={shuttle.id}
                data-testid={`shuttle-card-${shuttle.shuttle_id}`}
                className={`wms-surface rounded-2xl p-6 ${
                  isActive ? "ring-1 ring-emerald-300" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl text-white ${badgeBg} ${
                        isActive ? "shuttle-active-ring" : ""
                      }`}
                    >
                      {isActive ? <Zap className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-slate-900">
                          {shuttle.shuttle_id}
                        </span>
                        <ShuttleStatusBadge status={shuttle.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{shuttle.name}</p>
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditModal(shuttle)}
                      className="wms-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Update
                    </button>
                  )}
                </div>

                <div className="mt-5">
                  <BatteryBar pct={shuttle.battery_percentage} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#ECE9E1] pt-4 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Position
                      </div>
                      <div className="font-mono font-bold text-slate-900">
                        Bay {shuttle.current_location}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Last Updated
                      </div>
                      <div className="font-medium text-slate-700">
                        {new Date(shuttle.last_updated).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Telemetry Log Table */}
      <section className="wms-surface overflow-hidden rounded-2xl">
        <div className="border-b border-[#ECE9E1] px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Shuttle Telemetry Log</h2>
        </div>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#ECE9E1] bg-[#FAF9F6] text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Shuttle ID</th>
                <th className="px-5 py-3">Unit Name</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Battery</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {shuttles.map((s) => (
                <tr key={s.id} className="wms-table-row">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{s.shuttle_id}</td>
                  <td className="px-5 py-3.5 text-slate-700">{s.name}</td>
                  <td className="px-5 py-3.5">
                    <ShuttleStatusBadge status={s.status} />
                  </td>
                  <td className="px-5 py-3.5 font-mono font-semibold tabular-nums text-slate-900">
                    {s.battery_percentage}%
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-600">{s.current_location}</td>
                  <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                    {new Date(s.last_updated).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Admin Telemetry Update Modal */}
      {editingShuttle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="wms-surface w-full max-w-md rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE9E1] px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                Update {editingShuttle.shuttle_id} Telemetry
              </h3>
              <button
                type="button"
                onClick={() => setEditingShuttle(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#FAF9F6] hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTelemetry} className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ShuttleStatus)}
                  className="wms-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="IDLE">IDLE</option>
                  <option value="CHARGING">CHARGING</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Battery Percentage (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editBattery}
                  onChange={(e) => setEditBattery(e.target.value)}
                  className="wms-input w-full rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Current Location
                </label>
                <select
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="wms-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {ALL_GRID_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 border-t border-[#ECE9E1] pt-3">
                <button
                  type="button"
                  onClick={() => setEditingShuttle(null)}
                  className="wms-btn-ghost rounded-xl px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="wms-btn-primary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save Telemetry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
