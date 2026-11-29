import type { ShuttleStatus, UserRole } from "../types/wms";

export function RoleBadge({ role }: { role: UserRole }) {
  const cfg: Record<UserRole, { bg: string; color: string; border: string }> = {
    ADMIN: { bg: "#eef2ff", color: "#3730a3", border: "#c7d2fe" },
    TECHNICIAN: { bg: "#f0fdfa", color: "#0d6e62", border: "#99f6e4" },
    AUDITOR: { bg: "#fffbeb", color: "#92400e", border: "#fde68a" },
  };
  const { bg, color, border } = cfg[role];

  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase"
      style={{ background: bg, color, border: `1px solid ${border}` }}
    >
      {role}
    </span>
  );
}

export function ShuttleStatusBadge({ status }: { status: ShuttleStatus }) {
  const cfg: Record<ShuttleStatus, { bg: string; color: string; dot: string; border: string }> = {
    ACTIVE:      { bg: "#f0fdf4", color: "#15803d", dot: "#22c55e", border: "#bbf7d0" },
    IDLE:        { bg: "#f8fafc", color: "#475569", dot: "#94a3b8", border: "#e2e8f0" },
    CHARGING:    { bg: "#fffbeb", color: "#b45309", dot: "#f59e0b", border: "#fde68a" },
    MAINTENANCE: { bg: "#fff9f9", color: "#b91c1c", dot: "#ef4444", border: "#fecaca" },
  };
  const { bg, color, dot, border } = cfg[status];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
      style={{ background: bg, color, border: `1px solid ${border}` }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          background: dot,
          animation: status === "ACTIVE" ? "status-pulse 2s ease-in-out infinite" : undefined,
        }}
      />
      {status}
    </span>
  );
}
