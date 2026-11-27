import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, BatteryCharging, Bot, Clock, MapPin, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { ShuttleStatusBadge } from "../components/RoleBadge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { Shuttle, ShuttleStatus } from "../types/wms";

const ALL_GRID_CODES = ["A", "B", "C", "D", "E"].flatMap((col) =>
  [1, 2, 3, 4, 5].map((row) => `${col}${row}`)
);

export function ShuttleStatusPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingShuttle, setEditingShuttle] = useState<Shuttle | null>(null);
  const [editStatus, setEditStatus] = useState<ShuttleStatus>("IDLE");
  const [editBattery, setEditBattery] = useState("100");
  const [editLocation, setEditLocation] = useState("A1");
  const [saving, setSaving] = useState(false);

  const fetchShuttles = useCallback(async (isBackground = false) => {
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
      showToast({
        type: "error",
        title: "Invalid Battery",
        description: "Battery percentage must be an integer between 0 and 100.",
      });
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
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error && shuttles.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={() => fetchShuttles(false)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            Database-persisted fleet telemetry accessible across all warehouse roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchShuttles(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </button>
      </div>

      {shuttles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No automated shuttles registered in the database.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {shuttles.map((shuttle) => {
            const batteryColor =
              shuttle.battery_percentage >= 60
                ? "bg-emerald-500"
                : shuttle.battery_percentage >= 25
                ? "bg-amber-500"
                : "bg-rose-500";

            return (
              <div
                key={shuttle.id}
                data-testid={`shuttle-card-${shuttle.shuttle_id}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <Bot className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-slate-900">
                          {shuttle.shuttle_id}
                        </span>
                        <ShuttleStatusBadge status={shuttle.status} />
                      </div>
                      <p className="text-xs text-slate-500">{shuttle.name}</p>
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditModal(shuttle)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Update
                    </button>
                  )}
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                        <BatteryCharging className="h-4 w-4 text-slate-400" />
                        Battery Level
                      </span>
                      <span className="font-mono font-bold tabular-nums text-slate-900">
                        {shuttle.battery_percentage}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${batteryColor}`}
                        style={{ width: `${shuttle.battery_percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <div>
                        <div className="text-[11px] text-slate-400">Position</div>
                        <div className="font-mono font-semibold text-slate-900">
                          Bay {shuttle.current_location}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <div>
                        <div className="text-[11px] text-slate-400">Last Updated</div>
                        <div className="font-medium text-slate-800">
                          {new Date(shuttle.last_updated).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Telemetry Summary Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Shuttle Telemetry Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Shuttle ID</th>
                <th className="px-5 py-3 font-semibold">Unit Name</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Battery</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shuttles.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{s.shuttle_id}</td>
                  <td className="px-5 py-3.5 text-slate-700">{s.name}</td>
                  <td className="px-5 py-3.5">
                    <ShuttleStatusBadge status={s.status} />
                  </td>
                  <td className="px-5 py-3.5 font-mono font-semibold tabular-nums text-slate-900">
                    {s.battery_percentage}%
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-700">{s.current_location}</td>
                  <td className="px-5 py-3.5 text-slate-500">
                    {new Date(s.last_updated).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editingShuttle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                Update {editingShuttle.shuttle_id} Telemetry
              </h3>
              <button
                type="button"
                onClick={() => setEditingShuttle(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTelemetry} className="space-y-4 px-6 py-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ShuttleStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="IDLE">IDLE</option>
                  <option value="CHARGING">CHARGING</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Battery Percentage (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editBattery}
                  onChange={(e) => setEditBattery(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Current Location
                </label>
                <select
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {ALL_GRID_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingShuttle(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {saving ? "Saving..." : "Save Telemetry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
