import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TOAST_CFG: Record<
  ToastType,
  { bg: string; border: string; iconColor: string; icon: React.ReactNode; accent: string }
> = {
  success: {
    bg: "#fff",
    border: "#bbf7d0",
    iconColor: "#16a34a",
    accent: "#22c55e",
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
  error: {
    bg: "#fff",
    border: "#fecaca",
    iconColor: "#dc2626",
    accent: "#ef4444",
    icon: <XCircle className="h-5 w-5" />,
  },
  warning: {
    bg: "#fff",
    border: "#fde68a",
    iconColor: "#d97706",
    accent: "#f59e0b",
    icon: <AlertTriangle className="h-5 w-5" />,
  },
  info: {
    bg: "#fff",
    border: "#bfdbfe",
    iconColor: "#2563eb",
    accent: "#3b82f6",
    icon: <Info className="h-5 w-5" />,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-4), { ...toast, id }]);
      window.setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const cfg = TOAST_CFG[toast.type];
          return (
            <div
              key={toast.id}
              role="status"
              className="toast-enter flex items-start gap-3 rounded-2xl p-4"
              style={{
                background: cfg.bg,
                border: `1px solid ${cfg.border}`,
                boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)",
                borderLeft: `4px solid ${cfg.accent}`,
              }}
            >
              <span style={{ color: cfg.iconColor, flexShrink: 0 }}>{cfg.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-slate-500">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="rounded-lg p-1 text-slate-300 hover:text-slate-500"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
