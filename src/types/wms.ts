export type UserRole = "ADMIN" | "TECHNICIAN" | "AUDITOR";

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login: string | null;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export type LocationType = "TRANSFER_POINT" | "STORAGE";
export type LocationStatus = "TRANSFER" | "EMPTY" | "OCCUPIED";

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string | null;
  is_active: boolean;
  notes: string;
  loaded_by_username: string;
  loaded_at: string;
  unloaded_by_username: string;
  unloaded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WarehouseLocation {
  id: number;
  code: string;
  column: string;
  row: number;
  location_type: LocationType;
  status: LocationStatus;
  active_pallet: Pallet | null;
  updated_at: string;
}

export interface WarehouseSummary {
  total_locations: number;
  total_storage_locations: number;
  occupied_count: number;
  free_count: number;
  occupancy_percentage: number;
}

export interface WarehouseMapResponse {
  summary: WarehouseSummary;
  locations: WarehouseLocation[];
}

export type TransactionAction = "LOAD" | "UNLOAD";

export interface WarehouseTransaction {
  id: number;
  action: TransactionAction;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  performed_by_username: string;
  notes: string;
  created_at: string;
}

export interface OccupancyHistoryPoint {
  date: string;
  total_storage_locations: number;
  occupied_count: number;
  free_count: number;
  occupancy_percentage: number;
  loads_count: number;
  unloads_count: number;
  calculation_method: string;
  updated_at: string;
}

export interface DashboardStats {
  total_storage_locations: number;
  total_occupied_locations: number;
  total_free_locations: number;
  occupancy_percentage: number;
  total_pallets_in_warehouse: number;
  total_units_in_warehouse: number;
  recent_activities: WarehouseTransaction[];
  pallet_summary: Pallet[];
  history: OccupancyHistoryPoint[];
  history_methodology: string;
}

export type ShuttleStatus = "IDLE" | "ACTIVE" | "CHARGING" | "MAINTENANCE";

export interface Shuttle {
  id: number;
  shuttle_id: string;
  name: string;
  status: ShuttleStatus;
  battery_percentage: number;
  current_location: string;
  last_updated: string;
  created_at: string;
}

export interface LoadPalletPayload {
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  notes?: string;
}

export interface LoadUnloadResponse {
  detail: string;
  pallet: Pallet;
  location: WarehouseLocation;
  transaction: WarehouseTransaction;
  summary: WarehouseSummary;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  password: string;
}

export interface UpdateUserPayload {
  email?: string;
  full_name?: string;
  role?: UserRole;
  is_active?: boolean;
}
