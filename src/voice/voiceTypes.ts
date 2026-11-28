import type { ComplaintCategory, Language } from '../types';

export type { Language, ComplaintCategory };

export type VoiceMode = 'voice' | 'text';

export type ConversationStepId =
  | 'problem_description'
  | 'category_clarification'
  | 'category_followup'
  | 'location'
  | 'photo'
  | 'summary'
  | 'completed'
  | 'cancelled';

export interface VoiceMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
}

export interface TTSOptions {
  text: string;
  lang: Language;
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: SpeechSynthesisVoice | null;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (errorMessage: string) => void;
}

export interface STTResult {
  transcript: string;
  isFinal: boolean;
  confidence?: number;
}

export interface SpeechRecognitionOptions {
  lang: Language;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (result: STTResult) => void;
  onError?: (error: { error: string; message: string }) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface ComplaintConversationData {
  complaintId?: string;
  category?: ComplaintCategory;
  description?: string;
  locationText?: string;
  latitude?: number | null;
  longitude?: number | null;
  photoFile?: File;
  photoPreview?: string;
  preferredLanguage: Language;
  confirmed: boolean;
}

export interface VoiceAvailabilityInfo {
  ttsSupported: boolean;
  nativeVoiceAvailable: boolean;
  usingFallback: boolean;
  message: string;
}
