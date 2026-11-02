import { cookies } from 'next/headers';
import { z } from 'zod';
import type { AuthResponse, LoginPayload, UserProfile } from './authTypes';

const SESSION_COOKIE = 'nt_demo_session';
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
  const store = await cookies();
  store.set(
    SESSION_COOKIE,
    JSON.stringify({ email, expiresAt: Date.now() + SESSION_SECONDS * 1000 }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_SECONDS
    }
  );
  return { user: demoProfile(email) };
}

export async function getDemoUser(): Promise<UserProfile> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) throw new Error('No demo session');
  try {
    const session = sessionSchema.parse(JSON.parse(value));
    if (session.expiresAt <= Date.now()) throw new Error('Expired session');
    return demoProfile(session.email);
  } catch {
    throw new Error('Invalid demo session');
  }
}

export async function logoutDemo(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
