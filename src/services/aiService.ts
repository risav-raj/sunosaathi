import { apiRequest } from './apiClient';
import type { ComplaintCategory, Language } from '../types';
import type { ConversationStepId } from '../voice/voiceTypes';

export interface AiAssistResponse {
  assisted: boolean;
  detectedLanguage?: Language;
  category?: ComplaintCategory | null;
  locationHint?: string | null;
  reply?: string;
}

export interface AdminEntryCheck {
  isAdminDomain: boolean;
  isAdminLoginRoute: boolean;
}

export interface AdminPortalSettingsResponse {
  settings: Array<{ setting_key: string; setting_value: string; updated_at: string }>;
  databaseConfirmed: boolean;
  tables: {
    users: number;
    complaints: number;
    statusHistory: number;
  };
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

export async function fetchAdminPortalSettings(): Promise<AdminPortalSettingsResponse> {
  return apiRequest<AdminPortalSettingsResponse>('/admin/settings');
}

export async function updateAdminPortalSettings(updates: {
  adminLoginPath?: string;
  adminDomain?: string;
  googleClientId?: string;
  elevenLabsVoiceId?: string;
}): Promise<{ ok: boolean; settings: AdminPortalSettingsResponse['settings'] }> {
  return apiRequest<{ ok: boolean; settings: AdminPortalSettingsResponse['settings'] }>(
    '/admin/settings',
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
}
