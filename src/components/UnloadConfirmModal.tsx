import { useState } from "react";
import { AlertTriangle, PackageMinus, X } from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import type { LoadUnloadResponse, WarehouseLocation } from "../types/wms";

interface UnloadConfirmModalProps {
  location: WarehouseLocation | null;
  onClose: () => void;
  onSuccess: (response: LoadUnloadResponse) => void;
}

export function UnloadConfirmModal({
  location,
  onClose,
  onSuccess,
}: UnloadConfirmModalProps) {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!location || !location.active_pallet) return null;

  const pallet = location.active_pallet;

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const response = await wmsApi.unloadLocation(location.code, notes.trim());
      setNotes("");
      onSuccess(response);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to unload pallet. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unload-pallet-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <PackageMinus className="h-5 w-5" />
            </div>
            <div>
              <h2 id="unload-pallet-title" className="text-base font-bold text-slate-900">
                Confirm Pallet Unload
              </h2>
              <p className="text-xs text-slate-500">Storage Bay {location.code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !submitting && onClose()}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close confirmation dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">{pallet.pallet_number}</span>
              <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-xs text-slate-700">
                {pallet.barcode}
              </span>
            </div>
            <p className="mt-1.5 text-slate-700">{pallet.item_name}</p>
            <p className="mt-1 text-xs text-slate-500">
              Quantity: <strong className="text-slate-700">{pallet.quantity} units</strong> · Bay{" "}
              <strong className="text-slate-700">{location.code}</strong>
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Unloading moves the pallet out via transient Transfer Point A1, removes it from
              active stock, and frees bay {location.code} immediately.
            </span>
          </div>

          <div>
            <label htmlFor="unload-notes" className="mb-1 block text-xs font-semibold text-slate-700">
              Dispatch / Unload Note (Optional)
            </label>
            <input
              id="unload-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Outbound dock dispatch"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting}
              data-testid="confirm-unload-button"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? "Unloading..." : "Confirm Unload"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
