import { apiRequest } from './apiClient';

export const ELEVENLABS_SOFT_VOICES: Array<{ id: string; label: string; tone: string }> = [
  { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Sarah', tone: 'Soft & Warm (Default)' },
  { id: '21m00Tcm4TlvDq8ikWAM', label: 'Rachel', tone: 'Calm Civic Assistant' },
  { id: 'XrExE9yKIg1WjnnlVkGX', label: 'Matilda', tone: 'Friendly & Clear' },
  { id: 'AZnzlk1XvdvUeBnXmlld', label: 'Domi', tone: 'Articulate & Gentle' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', label: 'Lily', tone: 'Warm Multilingual' },
];

export async function synthesizeElevenLabsSpeech(
  text: string,
  voiceId?: string
): Promise<Blob | null> {
  try {
    const response = await fetch('/api/voice/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId }),
    });
    if (!response.ok) return null;
    const contentType = response.headers.get('Content-Type') || '';
    if (!contentType.includes('audio')) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

export async function transcribeWithElevenLabs(
  audioBlob: Blob,
  languageCode?: string
): Promise<{ text: string; languageCode?: string } | null> {
  try {
    const form = new FormData();
    form.append('audio', audioBlob, 'recording.webm');
    if (languageCode) {
      form.append('language_code', languageCode);
    }
    const response = await fetch('/api/voice/stt', {
      method: 'POST',
      body: form,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { text?: string; languageCode?: string };
    if (!data?.text) return null;
    return { text: data.text, languageCode: data.languageCode };
  } catch {
    return null;
  }
}

export interface AuthConfigResponse {
  googleClientId: string;
  googleRedirectAvailable?: boolean;
  elevenLabsEnabled: boolean;
  elevenLabsVoiceId?: string;
  demoCitizenEnabled?: boolean;
  demoAdminEnabled?: boolean;
  siteEnabled?: boolean;
  siteOfflineMessage?: string;
}

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  return apiRequest<AuthConfigResponse>('/auth/config');
}
