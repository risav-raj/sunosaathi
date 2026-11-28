export type Language = 'hi' | 'en' | 'hinglish' | 'bhojpuri' | 'maithili';

export type ComplaintCategory =
  | 'road_damage'
  | 'streetlight'
  | 'water_supply'
  | 'garbage';

export type ComplaintStatus =
  | 'submitted'
  | 'under_review'
  | 'in_progress'
  | 'resolved'
  | 'rejected';

export type DepartmentCode = 'roads' | 'electrical' | 'water' | 'sanitation' | 'all';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'citizen' | 'official' | 'admin';
  department?: DepartmentCode | null;
  isSuperAdmin?: boolean;
  preferredLanguage: Language;
  createdAt: Date;
  updatedAt: Date;
}

export interface DepartmentNotification {
  id: string;
  department: DepartmentCode;
  complaintId: string | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

export interface Complaint {
  complaintId: string;
  userId: string;
  submittedByName?: string | null;
  submittedByEmail?: string | null;
  category: ComplaintCategory;
  description: string;
  locationText: string;
  latitude?: number | null;
  longitude?: number | null;
  photoUrl?: string | null;
  preferredLanguage: Language;
  status: ComplaintStatus;
  resolvedAt?: Date | null;
  purgeAfter?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  rejectionReason?: string | null;
}

export interface PublicStatusHistoryItem {
  status: ComplaintStatus;
  note: string;
  updatedAt: Date;
}

export interface PublicComplaintTracking {
  complaintId: string;
  category: ComplaintCategory;
  locationSummary: string;
  status: ComplaintStatus;
  rejectionReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
  history: PublicStatusHistoryItem[];
  isPublicView: true;
}

export interface StatusHistoryEntry {
  id: string;
  complaintId?: string;
  status: ComplaintStatus;
  note: string;
  updatedBy: string;
  createdAt: Date;
}

export interface VoiceMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
  isSpeaking?: boolean;
  isListening?: boolean;
}

export interface VoiceState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  finalTranscript: string;
  error: string | null;
  language: Language;
  voiceMode: 'voice' | 'text';
}

export interface TTSOptions {
  text: string;
  lang: Language;
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: SpeechSynthesisVoice | null;
}

export interface STTResult {
  transcript: string;
  isFinal: boolean;
  confidence?: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface ComplaintFormData {
  category: ComplaintCategory | '';
  description: string;
  locationText: string;
  latitude?: number | null;
  longitude?: number | null;
  photoFile?: File;
  photoPreview?: string;
  preferredLanguage: Language;
}

export interface CategoryInfo {
  id: ComplaintCategory;
  name: Record<Language, string>;
  description: Record<Language, string>;
  icon: 'road' | 'lamp' | 'droplet' | 'trash';
  color: 'orange' | 'yellow' | 'blue' | 'green';
}

export interface DemoAccount {
  email: string;
  password: string;
  role: 'citizen' | 'admin';
  name: string;
}
