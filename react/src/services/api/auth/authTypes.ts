export interface UserProfile {
  id: string | number;
  name: string;
  email: string;
  role?: string;
  isDemo?: boolean;
  avatarUrl?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken?: string;
}
