import React, { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  Boxes,
  ChevronRight,
  Grid2x2,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { RoleBadge } from "./RoleBadge";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/warehouse", label: "Warehouse Map", icon: Grid2x2 },
  { to: "/shuttle", label: "Shuttle Status", icon: Bot },
  { to: "/users", label: "User Management", icon: Users, adminOnly: true },
];

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Operations Command Center",
    subtitle: "5×5 facility overview, live capacity telemetry, and stock movements",
  },
  "/warehouse": {
    title: "Warehouse Floor Map",
    subtitle: "Interactive 5×5 storage matrix with 3-second real-time sync",
  },
  "/shuttle": {
    title: "Automated Shuttle Fleet",
    subtitle: "Database-backed aisle shuttle status and battery telemetry",
  },
  "/users": {
    title: "User & Access Management",
    subtitle: "Account directory, RBAC role assignments, and password administration",
  },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const headerInfo = PAGE_TITLES[location.pathname] ?? {
    title: "GridSync WMS",
    subtitle: "Warehouse Management System",
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E1118] text-[#C2CBD9]">
      {/* Distinctive Brand Header */}
      <div className="flex items-center justify-between border-b border-[#1F2636] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B5BDB] text-white shadow-sm ring-1 ring-white/10">
            <Boxes className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[13px] font-bold tracking-tight text-white">
              GridSync
              <span className="rounded bg-[#1F2636] px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-[#919EB6]">
                WMS
              </span>
            </div>
            <div className="text-[11px] text-[#697794]">5×5 Automated Bay</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-[#919EB6] transition hover:bg-white/5 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Facility status pill inside sidebar */}
      <div className="mx-3 mt-4 rounded-lg border border-[#1F2636] bg-[#161B26] px-3 py-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#697794]">
            Facility Node
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 status-pulse" />
            BAY-01
          </span>
        </div>
      </div>

      {/* Navigation Group */}
      <div className="px-5 pb-1.5 pt-5">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#46536E]">
          Workspace
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3 pb-4" aria-label="Primary navigation">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium ${
                  isActive ? "nav-active-pill" : "nav-link-item"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#93C5FD]" : "text-[#697794] group-hover:text-[#C2CBD9]"
                    }`}
                  />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#93C5FD]/70" />}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Operator Session Panel */}
      {user && (
        <div className="border-t border-[#1F2636] p-3">
          <div className="rounded-xl border border-[#1F2636] bg-[#161B26] p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B5BDB]/25 font-mono text-xs font-bold text-[#93C5FD] ring-1 ring-[#3B5BDB]/40">
                {(user.full_name || user.username).charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-white">
                  {user.full_name || user.username}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="truncate font-mono text-[10px] text-[#697794]">
                    @{user.username}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <RoleBadge role={user.role} />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364C] bg-[#1F2636] px-2.5 py-1 text-[11px] font-medium text-[#C2CBD9] transition hover:border-[#46536E] hover:bg-[#2C364C] hover:text-white"
              >
                <LogOut className="h-3 w-3" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F3] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#090B10]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-60 max-w-[82vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-w-0 min-h-screen flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E5E1D8] bg-[#F7F6F3]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="wms-btn-ghost rounded-lg p-1.5 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[14px] font-bold tracking-tight text-slate-900 sm:text-[15px]">
                {headerInfo.title}
              </h1>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          {user && (
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="hidden items-center gap-2 sm:flex">
                <span className="font-mono text-xs font-medium text-slate-500">{user.username}</span>
                <RoleBadge role={user.role} />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                data-testid="topbar-logout"
                className="wms-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
