import { z } from 'zod';
import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';

const SESSION_KEY = 'nt_demo_session';
const SESSION_SECONDS = 60 * 60 * 8;
const sessionSchema = z.object({ email: z.string().email(), expiresAt: z.number() });
const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256)
});

function demoProfile(email: string): UserProfile {
  return { id: 'demo-admin', name: 'Demo Admin', email, role: 'Administrator', isDemo: true };
}

export async function loginDemo(payload: LoginPayload): Promise<AuthResponse> {
  const { email } = credentialsSchema.parse(payload);
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ email, expiresAt: Date.now() + SESSION_SECONDS * 1000 })
  );
  return { user: demoProfile(email) };
}

export function getStoredDemoUser(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = localStorage.getItem(SESSION_KEY);
    if (!value) return null;
    const session = sessionSchema.parse(JSON.parse(value));
    if (session.expiresAt <= Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return demoProfile(session.email);
  } catch {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Storage can be unavailable in private browsing modes.
    }
    return null;
  }
}

export async function getDemoUser(): Promise<UserProfile> {
  const user = getStoredDemoUser();
  if (!user) throw new Error('No demo session');
  return user;
}

export async function logoutDemo(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
}
