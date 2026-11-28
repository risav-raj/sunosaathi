import type {
  CategoryInfo,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Language,
  PublicComplaintTracking,
  StatusHistoryEntry,
} from '../types';
import { apiRequest } from './apiClient';

const DRAFT_STORAGE_KEY = 'sunosaathi-complaint-draft';

const CATEGORIES: CategoryInfo[] = [
  {
    id: 'road_damage',
    name: {
      hi: 'सड़क खराबी / गड्ढे',
      en: 'Road Damage / Potholes',
      hinglish: 'Road Damage / Gaddhe',
      bhojpuri: 'सड़क खराबी / गढ़वा',
      maithili: 'सड़क खराबी / गाछी',
    },
    description: {
      hi: 'सड़क में बड़े गड्ढे, टूटी हुई सड़क, या मरम्मत की जरूरत',
      en: 'Large potholes, broken roads, or roads needing repair',
      hinglish: 'Sadak mein bade gaddhe, tooti hui sadak, ya repair ki zaroorat',
      bhojpuri: 'सड़क में बड़ गढ़वा, टूटी हुई सड़क, या मरम्मत के जरूरत',
      maithili: 'सड़क में बड़ गाछी, टूटी हुई सड़क, या मरम्मत के जरूरत',
    },
    icon: 'road',
    color: 'orange',
  },
  {
    id: 'streetlight',
    name: {
      hi: 'स्ट्रीट लाइट खराब',
      en: 'Broken Streetlight',
      hinglish: 'Streetlight Kharab',
      bhojpuri: 'स्ट्रीट लाइट खराब',
      maithili: 'स्ट्रीट लाइट खराब',
    },
    description: {
      hi: 'बंद या टूटी हुई स्ट्रीट लाइट, अंधेरे में खतरा',
      en: 'Non-working or broken streetlights, safety hazard in dark',
      hinglish: 'Band ya tooti hui streetlight, andhere mein khatra',
      bhojpuri: 'बंद या टूटी हुई स्ट्रीट लाइट, अंधेरे में खतरा',
      maithili: 'बंद या टूटी हुई स्ट्रीट लाइट, अंधेरे में खतरा',
    },
    icon: 'lamp',
    color: 'yellow',
  },
  {
    id: 'water_supply',
    name: {
      hi: 'पानी की समस्या',
      en: 'Water Supply Problem',
      hinglish: 'Pani Ki Samasya',
      bhojpuri: 'पानी के समस्या',
      maithili: 'पानी के समस्या',
    },
    description: {
      hi: 'पानी नहीं आ रहा, गंदा पानी, कम प्रेशर, या लीकेज',
      en: 'No water supply, dirty water, low pressure, or leakage',
      hinglish: 'Pani nahi aa raha, ganda pani, kam pressure, ya leakage',
      bhojpuri: 'पानी ना आवत, गंदा पानी, कम प्रेशर, या लीकेज',
      maithili: 'पानी ना अइत, गंदा पानी, कम प्रेशर, या लीकेज',
    },
    icon: 'droplet',
    color: 'blue',
  },
  {
    id: 'garbage',
    name: {
      hi: 'कचरा / सफाई',
      en: 'Garbage / Sanitation',
      hinglish: 'Kachra / Safai',
      bhojpuri: 'कचरा / सफाई',
      maithili: 'कचरा / सफाई',
    },
    description: {
      hi: 'कचरा नहीं उठ रहा, गंदगी जमा, या नाली बंद',
      en: 'Garbage not collected, waste accumulation, or blocked drains',
      hinglish: 'Kachra nahi uth raha, gandagi jama, ya naali band',
      bhojpuri: 'कचरा ना उठत, गंदगी जमा, या नाली बंद',
      maithili: 'कचरा ना उठैत, गंदगी जमा, या नाली बंद',
    },
    icon: 'trash',
    color: 'green',
  },
];

export function getCategories(): CategoryInfo[] {
  return CATEGORIES;
}

export function getCategoryById(id: string): CategoryInfo | undefined {
  return CATEGORIES.find((cat) => cat.id === id);
}

export function generateComplaintId(): string {
  const year = new Date().getFullYear();
  const array = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
    const num = (array[0] % 900000) + 100000;
    return `SS-${year}-${num}`;
  }
  const random = Math.floor(100000 + Math.random() * 900000);
  return `SS-${year}-${random}`;
}

export function sanitizeLocationForPublic(locationText: string): string {
  const trimmed = locationText.trim();
  if (trimmed.length <= 60) return trimmed;
  return `${trimmed.slice(0, 57)}...`;
}

interface RawComplaint {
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
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

function toComplaint(raw: RawComplaint): Complaint {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
  };
}

export async function createComplaint(
  complaintData: Omit<Complaint, 'complaintId' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> {
  const res = await apiRequest<{ complaintId: string }>('/complaints', {
    method: 'POST',
    body: JSON.stringify({
      category: complaintData.category,
      description: complaintData.description,
      locationText: complaintData.locationText,
      latitude: complaintData.latitude ?? null,
      longitude: complaintData.longitude ?? null,
      photoUrl: complaintData.photoUrl ?? null,
      preferredLanguage: complaintData.preferredLanguage,
    }),
  });
  clearComplaintDraft();
  return res.complaintId;
}

export async function getComplaintsByUser(): Promise<Complaint[]> {
  const res = await apiRequest<{ complaints: RawComplaint[] }>('/complaints');
  return res.complaints.map(toComplaint);
}

export async function getAllComplaints(filters?: {
  status?: ComplaintStatus;
  category?: string;
}): Promise<Complaint[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.category) params.set('category', filters.category);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await apiRequest<{ complaints: RawComplaint[] }>(`/admin/complaints${qs}`);
  return res.complaints.map(toComplaint);
}

export async function trackComplaint(
  complaintId: string
): Promise<
  | { kind: 'full'; complaint: Complaint; history: StatusHistoryEntry[] }
  | { kind: 'public'; tracking: PublicComplaintTracking }
  | null
> {
  const normalized = complaintId.trim().toUpperCase();
  if (!normalized) return null;

  try {
    const res = await apiRequest<
      | {
          kind: 'full';
          complaint: RawComplaint;
          history: Array<{
            id: string;
            complaintId: string;
            status: ComplaintStatus;
            note: string;
            updatedBy: string;
            createdAt: string;
          }>;
        }
      | {
          kind: 'public';
          tracking: {
            complaintId: string;
            category: ComplaintCategory;
            locationSummary: string;
            status: ComplaintStatus;
            rejectionReason?: string | null;
            createdAt: string;
            updatedAt: string;
            history: Array<{ status: ComplaintStatus; note: string; updatedAt: string }>;
            isPublicView: true;
          };
        }
    >(`/complaints/${encodeURIComponent(normalized)}`);

    if (res.kind === 'full') {
      return {
        kind: 'full',
        complaint: toComplaint(res.complaint),
        history: res.history.map((h) => ({
          ...h,
          createdAt: new Date(h.createdAt),
        })),
      };
    }

    return {
      kind: 'public',
      tracking: {
        ...res.tracking,
        createdAt: new Date(res.tracking.createdAt),
        updatedAt: new Date(res.tracking.updatedAt),
        history: res.tracking.history.map((h) => ({
          ...h,
          updatedAt: new Date(h.updatedAt),
        })),
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('not found')) return null;
    throw err;
  }
}

export async function updateComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  note: string,
  rejectionReason?: string
): Promise<void> {
  await apiRequest(`/admin/complaints/${encodeURIComponent(complaintId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note, rejectionReason }),
  });
}

export async function deleteAdminComplaint(complaintId: string): Promise<void> {
  await apiRequest(`/admin/complaints/${encodeURIComponent(complaintId)}`, {
    method: 'DELETE',
  });
}

export async function purgeCompletedComplaints(forceAll = false): Promise<number> {
  const res = await apiRequest<{ ok: boolean; deletedCount: number }>(
    '/admin/complaints/purge-completed',
    {
      method: 'POST',
      body: JSON.stringify({ forceAll }),
    }
  );
  return res.deletedCount;
}

export async function fetchOfficialComplaints(): Promise<{
  department: string;
  departmentLabel: string;
  complaints: Complaint[];
}> {
  const res = await apiRequest<{
    department: string;
    departmentLabel: string;
    complaints: RawComplaint[];
  }>('/official/complaints');
  return {
    department: res.department,
    departmentLabel: res.departmentLabel,
    complaints: res.complaints.map(toComplaint),
  };
}

export async function updateOfficialComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  note: string,
  options?: { rejectionReason?: string; wipeDataNow?: boolean }
): Promise<{ ok: boolean; wiped?: boolean; purgeAfter?: string | null }> {
  return apiRequest(`/official/complaints/${encodeURIComponent(complaintId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status,
      note,
      rejectionReason: options?.rejectionReason,
      wipeDataNow: options?.wipeDataNow === true,
    }),
  });
}

export async function fetchDepartmentNotifications(): Promise<{
  notifications: Array<{
    id: string;
    department: import('../types').DepartmentCode;
    complaintId: string | null;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
  }>;
  unreadCount: number;
}> {
  const res = await apiRequest<{
    notifications: Array<{
      id: string;
      department: import('../types').DepartmentCode;
      complaintId: string | null;
      title: string;
      message: string;
      isRead: boolean;
      createdAt: string;
    }>;
    unreadCount: number;
  }>('/official/notifications');
  return {
    notifications: res.notifications.map((n) => ({
      ...n,
      createdAt: new Date(n.createdAt),
    })),
    unreadCount: res.unreadCount,
  };
}

export async function markNotificationRead(id: string | 'all'): Promise<void> {
  await apiRequest(`/official/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function editAdminComplaint(
  complaintId: string,
  updates: {
    category?: ComplaintCategory;
    description?: string;
    locationText?: string;
    status?: ComplaintStatus;
    note?: string;
    rejectionReason?: string | null;
  }
): Promise<Complaint | null> {
  const res = await apiRequest<{ ok: boolean; complaint: RawComplaint | null }>(
    `/admin/complaints/${encodeURIComponent(complaintId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return res.complaint ? toComplaint(res.complaint) : null;
}

export async function getStatusHistory(complaintId: string): Promise<StatusHistoryEntry[]> {
  const result = await trackComplaint(complaintId);
  if (!result) return [];
  if (result.kind === 'full') return result.history;
  return result.tracking.history.map((h, i) => ({
    id: `pub_${i}`,
    complaintId,
    status: h.status,
    note: h.note,
    updatedBy: 'department',
    createdAt: h.updatedAt,
  }));
}

export function computeComplaintStats(complaints: Complaint[]) {
  return {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === 'submitted').length,
    underReview: complaints.filter((c) => c.status === 'under_review').length,
    inProgress: complaints.filter((c) => c.status === 'in_progress').length,
    resolved: complaints.filter((c) => c.status === 'resolved').length,
    rejected: complaints.filter((c) => c.status === 'rejected').length,
  };
}

export interface ComplaintDraft {
  category: ComplaintCategory | '';
  description: string;
  locationText: string;
  latitude?: number | null;
  longitude?: number | null;
  preferredLanguage: Language;
  savedAt: string;
}

export function saveComplaintDraft(draft: Omit<ComplaintDraft, 'savedAt'>): void {
  try {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ ...draft, savedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function loadComplaintDraft(): ComplaintDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ComplaintDraft;
  } catch {
    return null;
  }
}

export function clearComplaintDraft(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
