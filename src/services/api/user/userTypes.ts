export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: string;
  role: string;
  avatarUrl?: string;
  store?: string;
  bonusMethod?: 'fixed' | 'tiered';
  bonusPercent?: number;
  bonusTiers?: { from: number; percent: number }[];
  created_at: string;
  updated_at: string;
}

export interface UserFilters {
  page?: number;
  limit?: number;
  roles?: string;
  search?: string;
  sort?: string;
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
  store?: string;
  bonusMethod?: 'fixed' | 'tiered';
  bonusPercent?: number;
  bonusTiers?: { from: number; percent: number }[];
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
}

export interface UpdateUserPayload {
  id: number;
  values: UserMutationPayload;
}
