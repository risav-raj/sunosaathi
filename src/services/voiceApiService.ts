import { apiRequest } from './apiClient';

export async function synthesizeElevenLabsSpeech(text: string): Promise<Blob | null> {
  try {
    const response = await fetch('/api/voice/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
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
}

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  return apiRequest<AuthConfigResponse>('/auth/config');
}
