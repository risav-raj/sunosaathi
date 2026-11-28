import { apiRequest } from './apiClient';
import type { ComplaintCategory, Language } from '../types';
import type { ConversationStepId } from '../voice/voiceTypes';

export interface AiAssistResponse {
  assisted: boolean;
  detectedLanguage?: Language;
  category?: ComplaintCategory | null;
  locationHint?: string | null;
  separatedComplaints?: Array<{
    category: ComplaintCategory;
    description: string;
    locationHint?: string | null;
  }>;
  reply?: string;
}

export interface AdminEntryCheck {
  isAdminDomain: boolean;
  isAdminLoginRoute: boolean;
}

export interface AdminPortalSettingsResponse {
  settings: Array<{ setting_key: string; setting_value: string; updated_at: string }>;
  isSuperAdmin?: boolean;
  elevenLabsConfigured?: boolean;
  databaseConfirmed: boolean;
  databaseQuota?: string;
  tables: {
    users: number;
    complaints: number;
    statusHistory: number;
  };
  auditLogs?: Array<{
    id: string;
    actor_email: string;
    action: string;
    target: string;
    created_at: string;
  }>;
}

export async function resolveAdminEntry(
  pathname: string,
  hostname: string
): Promise<AdminEntryCheck> {
  return apiRequest<AdminEntryCheck>('/portal/resolve-admin-entry', {
    method: 'POST',
    body: JSON.stringify({ pathname, hostname }),
  });
}

export async function queryAiAssistant(params: {
  message: string;
  step: ConversationStepId;
  language: Language | 'auto';
}): Promise<AiAssistResponse> {
  return apiRequest<AiAssistResponse>('/ai/assist', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function markOfficialComplaintExamined(
  complaintId: string
): Promise<{ ok: boolean; autoUpdated: boolean; status: string; updatedAt?: string }> {
  return apiRequest<{ ok: boolean; autoUpdated: boolean; status: string; updatedAt?: string }>(
    `/official/complaints/${encodeURIComponent(complaintId)}/view`,
    { method: 'POST' }
  );
}

export async function fetchAdminPortalSettings(): Promise<AdminPortalSettingsResponse> {
  return apiRequest<AdminPortalSettingsResponse>('/admin/settings');
}

export async function updateAdminPortalSettings(updates: {
  adminLoginPath?: string;
  adminDomain?: string;
  googleClientId?: string;
  elevenLabsVoiceId?: string;
  demoCitizenEnabled?: boolean;
  demoAdminEnabled?: boolean;
  elevenLabsApiKey?: string;
  siteEnabled?: boolean;
  siteOfflineMessage?: string;
}): Promise<{ ok: boolean; settings: AdminPortalSettingsResponse['settings'] }> {
  return apiRequest<{ ok: boolean; settings: AdminPortalSettingsResponse['settings'] }>(
    '/admin/settings',
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
}

export interface ManagedUserRecord {
  uid: string;
  name: string;
  email: string;
  role: 'citizen' | 'official' | 'admin';
  department: 'roads' | 'electrical' | 'water' | 'sanitation' | 'all' | null;
  isSuperAdmin?: boolean;
  preferredLanguage: Language;
  createdAt: string;
  updatedAt: string;
}

export async function fetchAdminUsers(): Promise<ManagedUserRecord[]> {
  const res = await apiRequest<{ users: ManagedUserRecord[] }>('/admin/users');
  return res.users;
}

export async function createAdminUser(params: {
  name: string;
  email: string;
  password: string;
  role: 'citizen' | 'official' | 'admin';
  department?: 'roads' | 'electrical' | 'water' | 'sanitation' | 'all' | null;
  preferredLanguage?: Language;
}): Promise<ManagedUserRecord | null> {
  const res = await apiRequest<{ ok: boolean; user: ManagedUserRecord | null }>('/admin/users', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.user;
}

export async function updateAdminUser(
  uid: string,
  updates: {
    name?: string;
    role?: 'citizen' | 'official' | 'admin';
    department?: 'roads' | 'electrical' | 'water' | 'sanitation' | 'all' | null;
    preferredLanguage?: Language;
    newPassword?: string;
  }
): Promise<ManagedUserRecord | null> {
  const res = await apiRequest<{ ok: boolean; user: ManagedUserRecord | null }>(
    `/admin/users/${encodeURIComponent(uid)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return res.user;
}

export async function deleteAdminUser(uid: string): Promise<void> {
  await apiRequest(`/admin/users/${encodeURIComponent(uid)}`, {
    method: 'DELETE',
  });
}
