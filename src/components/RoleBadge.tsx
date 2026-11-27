import type { ShuttleStatus, UserRole } from "../types/wms";

export function RoleBadge({ role }: { role: UserRole }) {
  const styles: Record<UserRole, string> = {
    ADMIN: "bg-indigo-50 text-indigo-700 border-indigo-200",
    TECHNICIAN: "bg-blue-50 text-blue-700 border-blue-200",
    AUDITOR: "bg-amber-50 text-amber-800 border-amber-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${styles[role]}`}
    >
      {role}
    </span>
  );
}

export function ShuttleStatusBadge({ status }: { status: ShuttleStatus }) {
  const styles: Record<ShuttleStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
    IDLE: "bg-slate-100 text-slate-700 border-slate-200",
    CHARGING: "bg-amber-50 text-amber-700 border-amber-200",
    MAINTENANCE: "bg-rose-50 text-rose-700 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "ACTIVE"
            ? "bg-emerald-500"
            : status === "CHARGING"
            ? "bg-amber-500"
            : status === "MAINTENANCE"
            ? "bg-rose-500"
            : "bg-slate-400"
        }`}
      />
      {status}
    </span>
  );
}
