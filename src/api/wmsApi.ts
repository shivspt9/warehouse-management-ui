import { apiRequest } from "./client";
import type {
  CreateUserPayload,
  DashboardStats,
  LoadPalletPayload,
  LoadUnloadResponse,
  LoginResponse,
  Shuttle,
  ShuttleStatus,
  UpdateUserPayload,
  User,
  WarehouseMapResponse,
} from "../types/wms";

export const wmsApi = {
  login: (username: string, password: string) =>
    apiRequest<LoginResponse>("/auth/login/", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ username, password }),
    }),

  logout: (refresh: string | null) =>
    apiRequest<{ detail: string }>("/auth/logout/", {
      method: "POST",
      retryOn401: false,
      body: JSON.stringify(refresh ? { refresh } : {}),
    }),

  getMe: () => apiRequest<User>("/auth/me/"),

  getLocations: () => apiRequest<WarehouseMapResponse>("/locations/"),

  loadPallet: (payload: LoadPalletPayload) =>
    apiRequest<LoadUnloadResponse>("/pallets/load/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  unloadLocation: (locationCode: string, notes = "") =>
    apiRequest<LoadUnloadResponse>(`/locations/${encodeURIComponent(locationCode)}/unload/`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),

  getDashboard: () => apiRequest<DashboardStats>("/dashboard/"),

  getShuttles: () => apiRequest<Shuttle[]>("/shuttles/"),

  updateShuttle: (
    id: number,
    payload: Partial<{ status: ShuttleStatus; battery_percentage: number; current_location: string }>
  ) =>
    apiRequest<Shuttle>(`/shuttles/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getUsers: (params?: { search?: string; role?: string; is_active?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.role) query.set("role", params.role);
    if (params?.is_active) query.set("is_active", params.is_active);
    const qs = query.toString();
    return apiRequest<User[]>(`/users/${qs ? `?${qs}` : ""}`);
  },

  createUser: (payload: CreateUserPayload) =>
    apiRequest<User>("/users/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateUser: (id: number, payload: UpdateUserPayload) =>
    apiRequest<User>(`/users/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  resetUserPassword: (id: number, new_password: string, confirm_password: string) =>
    apiRequest<{ detail: string; user: User }>(`/users/${id}/reset-password/`, {
      method: "POST",
      body: JSON.stringify({ new_password, confirm_password }),
    }),

  deleteUser: (id: number) =>
    apiRequest<{ detail: string }>(`/users/${id}/`, {
      method: "DELETE",
    }),
};
