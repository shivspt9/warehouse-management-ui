import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  KeyRound,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { ApiError } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import { RoleBadge } from "../components/RoleBadge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { User, UserRole } from "../types/wms";

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create User modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("TECHNICIAN");
  const [newPassword, setNewPassword] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Reset Password modal state
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await wmsApi.getUsers({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
      });
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load user directory.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchUsers();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!newUsername.trim()) {
      setCreateError("Username is required.");
      return;
    }
    if (newPassword.length < 8) {
      setCreateError("Password must be at least 8 characters long.");
      return;
    }

    setCreating(true);
    try {
      const created = await wmsApi.createUser({
        username: newUsername.trim(),
        full_name: newFullName.trim(),
        email: newEmail.trim(),
        role: newRole,
        password: newPassword,
      });
      setUsers((prev) => [created, ...prev]);
      setCreateOpen(false);
      setNewUsername("");
      setNewFullName("");
      setNewEmail("");
      setNewRole("TECHNICIAN");
      setNewPassword("");
      showToast({
        type: "success",
        title: "User Created",
        description: `Account '${created.username}' assigned role ${created.role}.`,
      });
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "Failed to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (target: User, role: UserRole) => {
    if (target.role === role) return;
    try {
      const updated = await wmsApi.updateUser(target.id, { role });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast({
        type: "success",
        title: "Role Updated",
        description: `${updated.username} is now ${updated.role}.`,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Role Change Rejected",
        description: err instanceof ApiError ? err.message : "Could not update user role.",
      });
    }
  };

  const handleToggleActive = async (target: User) => {
    try {
      const updated = await wmsApi.updateUser(target.id, { is_active: !target.is_active });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast({
        type: updated.is_active ? "success" : "warning",
        title: updated.is_active ? "Account Reactivated" : "Access Deactivated",
        description: `${updated.username} is now ${updated.is_active ? "active" : "inactive"}.`,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Action Failed",
        description: err instanceof ApiError ? err.message : "Could not update user status.",
      });
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);

    if (resetPassword.length < 8) {
      setResetError("New password must be at least 8 characters long.");
      return;
    }
    if (resetPassword !== resetConfirm) {
      setResetError("Passwords do not match.");
      return;
    }

    setResetting(true);
    try {
      await wmsApi.resetUserPassword(resetTarget.id, resetPassword, resetConfirm);
      showToast({
        type: "success",
        title: "Password Reset",
        description: `Password updated for '${resetTarget.username}'.`,
      });
      setResetTarget(null);
      setResetPassword("");
      setResetConfirm("");
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : "Could not reset password.");
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await wmsApi.deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      showToast({
        type: "success",
        title: "User Access Removed",
        description: `Removed account '${deleteTarget.username}'.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({
        type: "error",
        title: "Delete Failed",
        description: err instanceof ApiError ? err.message : "Could not delete user.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search, Filter & Primary CTA Toolbar */}
      <div className="wms-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search username, name, email…"
              data-testid="user-search-input"
              className="wms-input w-full rounded-xl py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="wms-input rounded-xl px-3 py-2 text-sm text-slate-700"
          >
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="TECHNICIAN">Technician</option>
            <option value="AUDITOR">Auditor</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
          data-testid="open-create-user-modal"
          className="wms-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <UserPlus className="h-4 w-4" />
          Create User
        </button>
      </div>

      {/* Users Directory Table */}
      <section className="wms-surface overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#ECE9E1] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#3B5BDB]" />
            <h2 className="text-sm font-bold text-slate-900">
              Authorized Personnel ({users.length})
            </h2>
          </div>
          <span className="rounded-full border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
            Admin RBAC Directory
          </span>
        </div>

        {error ? (
          <div className="p-8 text-center text-sm text-rose-600">{error}</div>
        ) : loading ? (
          <div className="p-10 text-center text-sm text-slate-400">Loading directory…</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No user accounts matched your filter.
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#ECE9E1] bg-[#FAF9F6] text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} data-testid={`user-row-${u.username}`} className="wms-table-row">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E1D8] bg-[#F7F6F3] font-mono text-xs font-bold text-slate-700">
                            {(u.full_name || u.username).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {u.full_name || u.username}
                              {isSelf && (
                                <span className="ml-1.5 rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#3B5BDB]">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              @{u.username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{u.email || "—"}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <RoleBadge role={u.role} />
                          {!isSelf && (
                            <select
                              aria-label={`Change role for ${u.username}`}
                              value={u.role}
                              onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                              className="wms-input rounded-lg px-2 py-1 text-[11px] text-slate-700"
                            >
                              <option value="ADMIN">ADMIN</option>
                              <option value="TECHNICIAN">TECHNICIAN</option>
                              <option value="AUDITOR">AUDITOR</option>
                            </select>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResetError(null);
                              setResetPassword("");
                              setResetConfirm("");
                              setResetTarget(u);
                            }}
                            title="Reset Password"
                            className="wms-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Reset PW
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            title={u.is_active ? "Deactivate access" : "Reactivate access"}
                            className="wms-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {u.is_active ? (
                              <>
                                <UserX className="h-3.5 w-3.5 text-amber-600" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                Activate
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(u)}
                            title="Remove user access"
                            className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Delete ${u.username}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create User Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
        >
          <div className="wms-surface w-full max-w-md rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE9E1] px-6 py-4">
              <h3 id="create-user-title" className="text-base font-bold text-slate-900">
                Create New User Account
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#FAF9F6] hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4 px-6 py-5" noValidate>
              {createError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{createError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g. tech_maya"
                  className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  name="full_name"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g. Maya Patel"
                  className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="maya@company.com"
                    className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Role</label>
                  <select
                    name="role"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="TECHNICIAN">TECHNICIAN</option>
                    <option value="AUDITOR">AUDITOR</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Initial Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  name="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#ECE9E1] pt-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="wms-btn-ghost rounded-xl px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  data-testid="submit-create-user"
                  className="wms-btn-primary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {creating ? "Creating…" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="wms-surface w-full max-w-md rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE9E1] px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                Reset Password · @{resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#FAF9F6] hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4 px-6 py-5">
              {resetError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  {resetError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={resetConfirm}
                  onChange={(e) => setResetConfirm(e.target.value)}
                  className="wms-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-[#ECE9E1] pt-3">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="wms-btn-ghost rounded-xl px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="wms-btn-primary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  {resetting ? "Updating…" : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="wms-surface w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Remove User Access</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Permanently remove user <strong>@{deleteTarget.username}</strong>? Historical pallet
              audit logs will retain their username snapshot.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="wms-btn-ghost rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? "Removing…" : "Remove Access"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
