import type { DemoAccount, Language, UserProfile } from '../types';
import { apiRequest, setStoredToken } from './apiClient';

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'citizen@demo.sunosaathi.app',
    password: 'demo123456',
    role: 'citizen',
    name: 'Ramesh Kumar (Demo Citizen)',
  },
  {
    email: 'admin@demo.sunosaathi.app',
    password: 'admin123456',
    role: 'admin',
    name: 'Nagar Seva Admin (Demo)',
  },
];

interface RawUser {
  uid: string;
  name: string;
  email: string;
  role: 'citizen' | 'official' | 'admin';
  department?: 'roads' | 'electrical' | 'water' | 'sanitation' | 'all' | null;
  isSuperAdmin?: boolean;
  preferredLanguage: Language;
  createdAt: string;
  updatedAt: string;
}

function toUserProfile(raw: RawUser): UserProfile {
  return {
    uid: raw.uid,
    name: raw.name,
    email: raw.email,
    role: raw.role === 'admin' ? 'admin' : raw.role === 'official' ? 'official' : 'citizen',
    department: raw.department || null,
    isSuperAdmin: Boolean(raw.isSuperAdmin),
    preferredLanguage: raw.preferredLanguage || 'en',
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
  };
}

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  const res = await apiRequest<{ user: RawUser | null }>('/auth/me');
  return res.user ? toUserProfile(res.user) : null;
}

export async function registerUser(
  email: string,
  password: string,
  name: string,
  preferredLanguage: Language = 'en'
): Promise<UserProfile> {
  const res = await apiRequest<{ user: RawUser; token: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name, preferredLanguage }),
  });
  setStoredToken(res.token);
  return toUserProfile(res.user);
}

export async function loginUser(email: string, password: string): Promise<UserProfile> {
  const res = await apiRequest<{ user: RawUser; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setStoredToken(res.token);
  return toUserProfile(res.user);
}

export async function loginGoogleCredential(credential: string): Promise<UserProfile> {
  const res = await apiRequest<{ user: RawUser; token: string }>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
  setStoredToken(res.token);
  return toUserProfile(res.user);
}

export async function registerOfficialAccount(params: {
  name: string;
  email: string;
  password: string;
  department: 'roads' | 'electrical' | 'water' | 'sanitation';
  portalPath: string;
  hostname: string;
}): Promise<UserProfile> {
  const res = await apiRequest<{ user: RawUser; token: string }>('/portal/official-register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  setStoredToken(res.token);
  return toUserProfile(res.user);
}

export async function loginDemoAccount(role: 'citizen' | 'admin' = 'citizen'): Promise<UserProfile> {
  if (!isDemoMode) {
    throw new Error('Demo quick login is only available in local demo mode.');
  }
  const res = await apiRequest<{ user: RawUser; token: string }>('/auth/demo', {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
  setStoredToken(res.token);
  return toUserProfile(res.user);
}

export async function updateUserProfile(updates: {
  name?: string;
  preferredLanguage?: Language;
}): Promise<UserProfile> {
  const res = await apiRequest<{ user: RawUser }>('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return toUserProfile(res.user);
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    setStoredToken(null);
  }
}

export async function deleteMyAccount(): Promise<void> {
  await apiRequest('/auth/me', { method: 'DELETE' });
  setStoredToken(null);
}

export function getDemoAccounts(): DemoAccount[] {
  return isDemoMode ? DEMO_ACCOUNTS : [];
}

export function isDemoAccount(email: string): boolean {
  return isDemoMode && DEMO_ACCOUNTS.some((acc) => acc.email === email);
}
