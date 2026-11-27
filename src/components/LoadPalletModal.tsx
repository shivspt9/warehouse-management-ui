import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, PackagePlus, X } from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import type { LoadUnloadResponse, WarehouseLocation } from "../types/wms";

interface LoadPalletModalProps {
  isOpen: boolean;
  locations: WarehouseLocation[];
  initialLocationCode?: string;
  onClose: () => void;
  onSuccess: (response: LoadUnloadResponse) => void;
}

export function LoadPalletModal({
  isOpen,
  locations,
  initialLocationCode,
  onClose,
  onSuccess,
}: LoadPalletModalProps) {
  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [locationCode, setLocationCode] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const locationsRef = useRef(locations);
  locationsRef.current = locations;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const firstEmpty = locationsRef.current.find(
      (loc) => loc.location_type === "STORAGE" && loc.status === "EMPTY"
    );
    setLocationCode(initialLocationCode || firstEmpty?.code || "B2");
  }, [isOpen, initialLocationCode]);

  if (!isOpen) return null;

  const resetForm = () => {
    setPalletNumber("");
    setBarcode("");
    setItemName("");
    setQuantity("1");
    setNotes("");
    setError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedPallet = palletNumber.trim();
    const trimmedBarcode = barcode.trim();
    const trimmedItem = itemName.trim();
    const trimmedLocation = locationCode.trim().toUpperCase();
    const parsedQty = Number(quantity);

    if (!trimmedPallet) {
      setError("Pallet number is required.");
      return;
    }
    if (!trimmedBarcode) {
      setError("Barcode is required.");
      return;
    }
    if (!trimmedItem) {
      setError("Item or product name is required.");
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setError("Quantity must be a positive whole number greater than 0.");
      return;
    }
    if (!trimmedLocation) {
      setError("Destination storage location is required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await wmsApi.loadPallet({
        pallet_number: trimmedPallet,
        barcode: trimmedBarcode,
        item_name: trimmedItem,
        quantity: parsedQty,
        location_code: trimmedLocation,
        notes: notes.trim(),
      });
      resetForm();
      onSuccess(response);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load pallet. Please check your connection and try again.");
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
      aria-labelledby="load-pallet-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 id="load-pallet-title" className="text-base font-bold text-slate-900">
                Load Pallet into Storage
              </h2>
              <p className="text-xs text-slate-500">
                Pallets enter via Transfer Point A1 into an empty storage bay.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {error && (
            <div
              role="alert"
              data-testid="load-pallet-error"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pallet-number" className="mb-1 block text-xs font-semibold text-slate-700">
                Pallet Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="pallet-number"
                name="pallet_number"
                type="text"
                value={palletNumber}
                onChange={(e) => setPalletNumber(e.target.value)}
                placeholder="e.g. PLT-1024"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="pallet-barcode" className="mb-1 block text-xs font-semibold text-slate-700">
                Barcode <span className="text-rose-500">*</span>
              </label>
              <input
                id="pallet-barcode"
                name="barcode"
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="e.g. 890100100999"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-name" className="mb-1 block text-xs font-semibold text-slate-700">
              Item / Product Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="item-name"
              name="item_name"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Brushless DC Motors"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pallet-quantity" className="mb-1 block text-xs font-semibold text-slate-700">
                Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                id="pallet-quantity"
                name="quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="destination-location" className="mb-1 block text-xs font-semibold text-slate-700">
                Destination Location <span className="text-rose-500">*</span>
              </label>
              <select
                id="destination-location"
                name="location_code"
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {locations.map((loc) => {
                  const tag =
                    loc.location_type === "TRANSFER_POINT"
                      ? "Transfer Point (Invalid)"
                      : loc.status === "OCCUPIED"
                      ? `Occupied (${loc.active_pallet?.pallet_number ?? ""})`
                      : "Empty";
                  return (
                    <option key={loc.code} value={loc.code}>
                      {loc.code} — {tag}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pallet-notes" className="mb-1 block text-xs font-semibold text-slate-700">
              Notes (Optional)
            </label>
            <input
              id="pallet-notes"
              name="notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receiving batch or handling instruction"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="submit-load-pallet"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? "Loading..." : "Confirm Load Pallet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
