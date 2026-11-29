import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Boxes,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";

const DEMO_CREDENTIALS = [
  {
    role: "Admin",
    username: "admin",
    password: "WmsAdmin#2026!",
    badgeClass: "bg-[#3B5BDB] text-white",
    cardClass: "border-[#C7D2FE] bg-[#EEF2FF]/70 hover:bg-[#EEF2FF]",
    description: "Full access & user control",
  },
  {
    role: "Technician",
    username: "technician",
    password: "WmsTech#2026!",
    badgeClass: "bg-emerald-700 text-white",
    cardClass: "border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50",
    description: "Load & unload pallets",
  },
  {
    role: "Auditor",
    username: "auditor",
    password: "WmsAudit#2026!",
    badgeClass: "bg-amber-600 text-white",
    cardClass: "border-amber-200 bg-amber-50/70 hover:bg-amber-50",
    description: "Read-only analytics & audit",
  },
];

function CredentialCard({
  cred,
  onUse,
}: {
  cred: (typeof DEMO_CREDENTIALS)[0];
  onUse: (username: string, password: string) => void;
}) {
  const [copied, setCopied] = useState<"user" | "pass" | null>(null);

  const copy = async (text: string, field: "user" | "pass") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(field);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts; auto-fill on card click remains available.
    }
  };

  return (
    <div
      className={`rounded-xl border p-3 transition ${cred.cardClass}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${cred.badgeClass}`}
          >
            {cred.role}
          </span>
          <span className="text-[11px] text-slate-600">{cred.description}</span>
        </div>
        <button
          type="button"
          onClick={() => onUse(cred.username, cred.password)}
          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          Fill
        </button>
      </div>

      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-2">
        <div className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1 ring-1 ring-black/5">
          <span className="text-[10px] font-medium text-slate-400">User</span>
          <div className="flex items-center gap-1">
            <code className="font-mono text-[11px] font-semibold text-slate-800">
              {cred.username}
            </code>
            <button
              type="button"
              onClick={() => copy(cred.username, "user")}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label={`Copy ${cred.role} username`}
            >
              {copied === "user" ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1 ring-1 ring-black/5">
          <span className="text-[10px] font-medium text-slate-400">Pass</span>
          <div className="flex items-center gap-1">
            <code className="font-mono text-[11px] font-semibold text-slate-800">
              {cred.password}
            </code>
            <button
              type="button"
              onClick={() => copy(cred.password, "pass")}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label={`Copy ${cred.role} password`}
            >
              {copied === "pass" ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("Please enter both your username and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(username, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to reach the warehouse API. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillCredentials = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="flex min-h-screen bg-[#F7F6F3]">
      {/* Left Architectural Brand Panel */}
      <div className="hidden flex-col justify-between bg-[#0E1118] p-10 text-white lg:flex lg:w-5/12 xl:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B5BDB] ring-1 ring-white/15">
            <Boxes className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-[15px] font-bold tracking-tight">GridSync WMS</div>
            <div className="text-[11px] text-[#919EB6]">Automated Warehouse Control</div>
          </div>
        </div>

        <div className="max-w-sm space-y-6">
          <div>
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#697794]">
              Smart Warehouse Operations
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
              Real-time 5×5 Bay Visibility &amp; Inventory Control
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-[#C2CBD9]">
            Track pallet intake through Transfer Point A1, monitor bay-level occupancy across 24
            storage slots, supervise aisle shuttle health, and enforce strict role-based audit
            controls.
          </p>

          <div className="flex flex-wrap gap-2">
            {["24 Storage Bays", "Live Sync (3s)", "RBAC Enforced", "JWT Secured"].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#1F2636] bg-[#161B26] px-3 py-1 text-xs font-medium text-[#C2CBD9]"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Architectural 5x5 Floor Blueprint Preview */}
          <div className="rounded-2xl border border-[#1F2636] bg-[#161B26]/80 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#697794]">
                5×5 Floor Topology
              </p>
              <span className="font-mono text-[10px] text-emerald-400">A1–E5</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 25 }, (_, i) => {
                const col = ["A", "B", "C", "D", "E"][i % 5];
                const row = Math.floor(i / 5) + 1;
                const code = `${col}${row}`;
                const isTransfer = code === "A1";
                const isOccupied = ["A2", "B2", "C3", "D1", "E4", "B4"].includes(code);
                return (
                  <div
                    key={code}
                    className={`flex aspect-square items-center justify-center rounded-md border font-mono text-[10px] font-semibold ${
                      isTransfer
                        ? "border-amber-500/60 bg-amber-500/20 text-amber-300"
                        : isOccupied
                        ? "border-rose-500/40 bg-rose-500/20 text-rose-300"
                        : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {code}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center gap-4 text-[10px] text-[#919EB6]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-emerald-400/70" />
                Empty
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-rose-400/70" />
                Occupied
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-amber-400/70" />
                Transfer A1
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#697794]">
          <ShieldCheck className="h-4 w-4 text-[#818CF8]" />
          <span>Protected by JWT authentication and backend RBAC enforcement</span>
        </div>
      </div>

      {/* Right Login Console */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B5BDB] text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <span className="text-base font-bold text-slate-900">GridSync WMS</span>
          </div>

          <div className="wms-surface rounded-2xl p-6 sm:p-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to WMS</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your operator credentials to access the warehouse console.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  data-testid="login-error"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="wms-input w-full rounded-xl py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="wms-input w-full rounded-xl py-2.5 pl-9 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="login-submit"
                className="wms-btn-primary mt-1 w-full rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? "Signing in…" : "Sign In"}
              </button>
            </form>

            {/* Demo Accounts */}
            <div className="mt-6">
              <div className="mb-3 flex items-center gap-2">
                <div className="h-px flex-1 bg-[#ECE9E1]" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Demo Access Tiers
                </span>
                <div className="h-px flex-1 bg-[#ECE9E1]" />
              </div>
              <div className="space-y-2">
                {DEMO_CREDENTIALS.map((cred) => (
                  <CredentialCard key={cred.role} cred={cred} onUse={fillCredentials} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
