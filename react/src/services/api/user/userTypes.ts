export interface User {
  id: number;
  abilities?: Partial<Record<'view' | 'update' | 'delete', true>>;
  roleId?: number;
  branchIds?: number[];
  storeIds?: number[];
  warehouseIds?: number[];
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: UserStatus;
  role: string;
  avatarUrl?: string;
  store?: string;
  bonusMethod?: 'fixed' | 'tiered';
  bonusPercent?: number;
  bonusTiers?: { from: number; percent: number }[];
  created_at: string;
  updated_at: string;
}

export type UserStatus = 'active' | 'inactive';

export interface UserFilters {
  page?: number;
  limit?: number;
  roles?: string[];
  status?: UserStatus;
  search?: string;
  sort?: string;
  sorting?: Array<{ id: string; desc: boolean }>;
}

export interface UsersResponse {
  success: boolean;
  time: string;
  message: string;
  total_users: number;
  offset: number;
  limit: number;
  users: User[];
}

export interface UserResponse {
  success: boolean;
  message: string;
  user?: User;
}

export interface UserMutationPayload {
  password?: string;
  avatarUrl?: string;
  branchIds?: number[];
  store?: string;
  bonusMethod?: 'fixed' | 'tiered';
  bonusPercent?: number;
  bonusTiers?: { from: number; percent: number }[];
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: string;
  status: UserStatus;
}

export interface UpdateUserPayload {
  id: number;
  values: UserMutationPayload;
}

export interface UserBranchOption {
  id: number;
  name: string;
  code: string;
}

export interface UserBranchAssignmentContext {
  canManage: boolean;
  branches: UserBranchOption[];
  selectedBranchId: number | null;
}
