import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  FileText,
  RefreshCw,
  ShieldAlert,
  MapPin,
  Database,
  Users,
  Settings,
  Trash2,
  UserPlus,
  Pencil,
  Eye,
  SlidersHorizontal,
  ShieldCheck,
  Lock,
  KeyRound,
  Power,
  PowerOff,
  RotateCcw,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ELEVENLABS_SOFT_VOICES } from '../services/voiceApiService';
import {
  fetchAdminPortalSettings,
  updateAdminPortalSettings,
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  type AdminPortalSettingsResponse,
  type ManagedUserRecord,
} from '../services/aiService';
import {
  getAllComplaints,
  computeComplaintStats,
  updateComplaintStatus,
  editAdminComplaint,
  deleteAdminComplaint,
  purgeCompletedComplaints,
  getStatusHistory,
} from '../services/complaintService';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  DepartmentCode,
  Language,
  StatusHistoryEntry,
} from '../types';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { toast } from '../components/ui/Toast';

type AdminTab = 'complaints' | 'users' | 'settings';

const STATUS_ORDER: ComplaintStatus[] = [
  'submitted',
  'under_review',
  'in_progress',
  'resolved',
  'rejected',
];

const statusLabels: Record<ComplaintStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

const categoryNames: Record<string, string> = {
  road_damage: 'Road Damage / Potholes',
  streetlight: 'Broken Streetlight',
  water_supply: 'Water Supply Problem',
  garbage: 'Garbage / Sanitation',
};

const DEPARTMENT_OPTIONS: Array<{ code: Exclude<DepartmentCode, 'all'>; label: string }> = [
  { code: 'roads', label: 'Roads & Highways' },
  { code: 'electrical', label: 'Streetlights & Electrical' },
  { code: 'water', label: 'Water Supply' },
  { code: 'sanitation', label: 'Sanitation & Waste' },
];

const DEPARTMENT_LABELS: Record<string, string> = {
  roads: 'Roads',
  electrical: 'Electrical',
  water: 'Water Supply',
  sanitation: 'Sanitation',
  all: 'All Departments',
};

export function AdminDashboard() {
  const { t, currentLanguage } = useLanguage();
  const { user, userProfile, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('complaints');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [usersList, setUsersList] = useState<ManagedUserRecord[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    underReview: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);

  // Complaint filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Modals for complaints
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // User search & modals
  const [userSearch, setUserSearch] = useState('');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUserRecord | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  // Portal settings
  const [portalMeta, setPortalMeta] = useState<AdminPortalSettingsResponse | null>(null);
  const [cfgLoginPath, setCfgLoginPath] = useState('/official-portal-access');
  const [cfgDomain, setCfgDomain] = useState('sunosaathi-admin.pages.dev');
  const [cfgGoogleClientId, setCfgGoogleClientId] = useState('');
  const [cfgElevenVoiceId, setCfgElevenVoiceId] = useState('EXAVITQu4vr4xnSDxMaL');
  const [cfgElevenApiKey, setCfgElevenApiKey] = useState('');
  const [demoCitizenEnabled, setDemoCitizenEnabled] = useState(false);
  const [demoAdminEnabled, setDemoAdminEnabled] = useState(false);
  const [siteEnabled, setSiteEnabled] = useState(true);
  const [siteOfflineMessage, setSiteOfflineMessage] = useState(
    'Suno Saathi is temporarily offline for scheduled maintenance. Please check back shortly.'
  );
  const [togglingDemo, setTogglingDemo] = useState(false);
  const [togglingSite, setTogglingSite] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const isAdmin = !!user && userProfile?.role === 'admin';
  const isSuperAdmin = Boolean(portalMeta?.isSuperAdmin || userProfile?.isSuperAdmin);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoading(true);
      const [allComplaints, meta, users] = await Promise.all([
        getAllComplaints(),
        fetchAdminPortalSettings().catch(() => null),
        fetchAdminUsers().catch(() => [] as ManagedUserRecord[]),
      ]);
      setComplaints(allComplaints);
      setStats(computeComplaintStats(allComplaints));
      setUsersList(users);
      if (meta) {
        setPortalMeta(meta);
        const pathRow = meta.settings.find((s) => s.setting_key === 'admin_login_path');
        const domRow = meta.settings.find((s) => s.setting_key === 'admin_domain');
        const gidRow = meta.settings.find((s) => s.setting_key === 'google_client_id');
        const vidRow = meta.settings.find((s) => s.setting_key === 'elevenlabs_voice_id');
        const dcRow = meta.settings.find((s) => s.setting_key === 'demo_citizen_enabled');
        const daRow = meta.settings.find((s) => s.setting_key === 'demo_admin_enabled');
        const siteRow = meta.settings.find((s) => s.setting_key === 'site_enabled');
        const siteMsgRow = meta.settings.find((s) => s.setting_key === 'site_offline_message');
        if (pathRow) setCfgLoginPath(pathRow.setting_value);
        if (domRow) setCfgDomain(domRow.setting_value);
        if (gidRow) setCfgGoogleClientId(gidRow.setting_value);
        if (vidRow) setCfgElevenVoiceId(vidRow.setting_value);
        setDemoCitizenEnabled(dcRow?.setting_value === 'true');
        setDemoAdminEnabled(daRow?.setting_value === 'true');
        setSiteEnabled(siteRow?.setting_value !== 'false');
        if (siteMsgRow?.setting_value) setSiteOfflineMessage(siteMsgRow.setting_value);
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
      toast(t('loadFailed'), { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, t]);

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAdmin, authLoading, loadData]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto text-center">
        <ShieldAlert className="h-12 w-12 text-red-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          Restricted Administrative Area
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Administrative access is only permitted through the dedicated administrative domain or the
          configured administrative login path.
        </p>
        <Link to="/">
          <Button variant="secondary">Return to Public Portal</Button>
        </Link>
      </Card>
    );
  }

  const filteredComplaints = complaints.filter((complaint) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      complaint.complaintId.toLowerCase().includes(q) ||
      complaint.description.toLowerCase().includes(q) ||
      complaint.locationText.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || complaint.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || complaint.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q)
    );
  });

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat(currentLanguage === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

  const handleStatusChange = async (
    complaintId: string,
    newStatus: ComplaintStatus,
    note: string,
    rejectionReason?: string
  ) => {
    setUpdatingStatus(true);
    try {
      await updateComplaintStatus(complaintId, newStatus, note, rejectionReason);
      toast(
        newStatus === 'resolved'
          ? `Complaint ${complaintId} marked Resolved (photo cleared; auto-deletes after 30 days).`
          : `Complaint ${complaintId} updated to ${statusLabels[newStatus]}.`,
        { variant: 'success' }
      );
      setShowStatusModal(false);
      await loadData();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Status update failed', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteCompletedComplaint = async (complaintId: string) => {
    try {
      await deleteAdminComplaint(complaintId);
      toast(`Report ${complaintId} and all related data permanently deleted.`, {
        variant: 'success',
      });
      await loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed', { variant: 'error' });
    }
  };

  const handlePurgeCompleted = async (forceAll: boolean) => {
    try {
      const deletedCount = await purgeCompletedComplaints(forceAll);
      toast(
        deletedCount > 0
          ? `Permanently removed ${deletedCount} completed complaint report(s).`
          : forceAll
            ? 'No completed reports found to remove.'
            : 'No resolved reports have exceeded the 30-day retention window.',
        { variant: 'info' }
      );
      await loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Purge failed', { variant: 'error' });
    }
  };

  const openDetailModal = async (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setShowDetailModal(true);
    try {
      const history = await getStatusHistory(complaint.complaintId);
      setStatusHistory(history);
    } catch {
      setStatusHistory([]);
    }
  };

  const handleEditRecord = async (
    complaintId: string,
    updates: {
      category: ComplaintCategory;
      description: string;
      locationText: string;
      status: ComplaintStatus;
      note: string;
    }
  ) => {
    setUpdatingStatus(true);
    try {
      await editAdminComplaint(complaintId, updates);
      toast(`Record ${complaintId} saved to Cloudflare D1.`, { variant: 'success' });
      setShowEditModal(false);
      await loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to edit record', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteUser = async (target: ManagedUserRecord) => {
    try {
      await deleteAdminUser(target.uid);
      toast(`Removed user account ${target.email}.`, { variant: 'success' });
      await loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete user', { variant: 'error' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Administration Control Center
            </h1>
            {portalMeta?.databaseConfirmed && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                <Database className="h-3.5 w-3.5" />
                Cloudflare D1 Connected ({portalMeta.tables.complaints} reports)
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage civic grievances, retention cleanup, citizen &amp; department official accounts, and portal configuration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/official">
            <Button variant="ghost" size="sm">
              View Department Desk
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadData()}
            icon={<RefreshCw className="h-4 w-4" />}
            loading={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Clear Tab Bar */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {[
          {
            id: 'complaints' as AdminTab,
            label: `Complaints & Retention (${complaints.length})`,
            icon: FileText,
          },
          {
            id: 'users' as AdminTab,
            label: `Users & Officials (${usersList.length})`,
            icon: Users,
          },
          {
            id: 'settings' as AdminTab,
            label: 'Portal & OAuth Settings',
            icon: Settings,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
                active
                  ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: COMPLAINTS & 1-MONTH RETENTION */}
      {activeTab === 'complaints' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <StatCard title={t('totalComplaints')} value={stats.total} icon={FileText} color="blue" />
            <StatCard title={t('pending')} value={stats.pending} icon={Clock} color="yellow" />
            <StatCard
              title={t('underReview')}
              value={stats.underReview}
              icon={AlertTriangle}
              color="blue"
            />
            <StatCard
              title={t('inProgress')}
              value={stats.inProgress}
              icon={TrendingUp}
              color="purple"
            />
            <StatCard title={t('resolved')} value={stats.resolved} icon={CheckCircle} color="green" />
            <StatCard title={t('rejected')} value={stats.rejected} icon={AlertTriangle} color="red" />
          </div>

          <Card padding="none">
            <CardContent className="p-0">
              <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col xl:flex-row gap-3 justify-between">
                <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by complaint ID, location, or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                  </div>
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
                    className="px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                  >
                    <option value="all">All Statuses</option>
                    {STATUS_ORDER.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                  >
                    <option value="all">All Categories</option>
                    {Object.entries(categoryNames).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handlePurgeCompleted(false)}
                  >
                    Sweep &gt;30d Expired
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => void handlePurgeCompleted(true)}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Purge All Completed
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                        ID &amp; Department
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                        Summary &amp; Location
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                        Status &amp; Retention
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                          Loading complaints...
                        </td>
                      </tr>
                    ) : filteredComplaints.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                          No complaints match the current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredComplaints.map((complaint) => {
                        const isCompleted =
                          complaint.status === 'resolved' || complaint.status === 'rejected';
                        return (
                          <tr
                            key={complaint.complaintId}
                            className="hover:bg-gray-50 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-3.5 align-top">
                              <div className="font-mono text-sm font-bold text-gray-900 dark:text-slate-100">
                                {complaint.complaintId}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {categoryNames[complaint.category] || complaint.category}
                              </div>
                            </td>

                            <td className="px-4 py-3.5 align-top max-w-md">
                              <p className="text-sm text-gray-800 dark:text-slate-200 line-clamp-2">
                                {complaint.description}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">{complaint.locationText}</span>
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                                <span className="text-slate-600 dark:text-slate-300 font-medium">
                                  Sent by: {complaint.submittedByName || complaint.userId}
                                </span>
                                {complaint.latitude != null && complaint.longitude != null && (
                                  <a
                                    href={`https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono text-emerald-700 dark:text-emerald-400 underline"
                                  >
                                    Map ({complaint.latitude.toFixed(4)}, {complaint.longitude.toFixed(4)})
                                  </a>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              <StatusBadge status={complaint.status} size="sm" />
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                Filed {formatDate(complaint.createdAt)}
                              </div>
                              {complaint.purgeAfter && (
                                <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400 mt-0.5">
                                  Auto-deletes {new Date(complaint.purgeAfter).toLocaleDateString('en-IN')}
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => void openDetailModal(complaint)}
                                  icon={<Eye className="h-3.5 w-3.5" />}
                                >
                                  View
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedComplaint(complaint);
                                    setShowEditModal(true);
                                  }}
                                  icon={<Pencil className="h-3.5 w-3.5" />}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedComplaint(complaint);
                                    setShowStatusModal(true);
                                  }}
                                >
                                  Status
                                </Button>
                                {!isCompleted ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                                    onClick={() =>
                                      void handleStatusChange(
                                        complaint.complaintId,
                                        'resolved',
                                        'Resolved by Administrator'
                                      )
                                    }
                                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                  >
                                    Done
                                  </Button>
                                ) : (
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={() =>
                                      void handleDeleteCompletedComplaint(complaint.complaintId)
                                    }
                                    icon={<Trash2 className="h-3.5 w-3.5" />}
                                  >
                                    Delete Report
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: USER & DEPARTMENT OFFICIAL MANAGEMENT */}
      {activeTab === 'users' && (
        <Card padding="none">
          <CardContent className="p-0">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users by name, email, role, or department..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                />
              </div>
              <Button
                size="sm"
                onClick={() => setShowAddUserModal(true)}
                icon={<UserPlus className="h-4 w-4" />}
              >
                Add User / Official
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                      User
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                      Role &amp; Department
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                      Language
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                        No user accounts match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.uid} className="hover:bg-gray-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900 dark:text-white">
                              {u.name}
                            </span>
                            {u.isSuperAdmin && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                <ShieldCheck className="h-3 w-3" />
                                Super Admin
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={clsx(
                              'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize',
                              u.role === 'admin'
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                                : u.role === 'official'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            )}
                          >
                            {u.role}
                          </span>
                          {u.department && (
                            <span className="ml-2 text-xs text-slate-600 dark:text-slate-400">
                              ({DEPARTMENT_LABELS[u.department] || u.department})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs uppercase text-slate-600 dark:text-slate-300">
                          {u.preferredLanguage}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setEditingUser(u)}
                              icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                            >
                              Edit Settings
                            </Button>
                            {u.uid !== user?.uid && !u.isSuperAdmin && (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => void handleDeleteUser(u)}
                                icon={<Trash2 className="h-3.5 w-3.5" />}
                              >
                                Remove
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: SUPER ADMIN SECURITY, DEMO TOGGLES & CLOUDFLARE D1 SETTINGS */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Super Admin Exclusive Demo Access Controls */}
          <Card padding="lg" className="border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Super Admin Authority Controls</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Demo Citizen &amp; Demo Admin Switchboard
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Control public availability of demo accounts on Cloudflare Pages. Disabled by default for public launch.
                </p>
              </div>
              {!isSuperAdmin && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Lock className="h-3.5 w-3.5" />
                  Super Admin Only
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    Demo Citizen Quick Account
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Allows instant Demo Citizen sign-in on `/login`
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={demoCitizenEnabled}
                  disabled={!isSuperAdmin || togglingDemo}
                  onClick={async () => {
                    setTogglingDemo(true);
                    try {
                      const next = !demoCitizenEnabled;
                      await updateAdminPortalSettings({ demoCitizenEnabled: next });
                      setDemoCitizenEnabled(next);
                      toast(
                        next ? 'Demo Citizen account ENABLED.' : 'Demo Citizen account DISABLED.',
                        { variant: 'success' }
                      );
                      await loadData();
                    } catch (err) {
                      toast(err instanceof Error ? err.message : 'Toggle failed', {
                        variant: 'error',
                      });
                    } finally {
                      setTogglingDemo(false);
                    }
                  }}
                  className={clsx(
                    'relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-40',
                    demoCitizenEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  )}
                >
                  <span
                    className={clsx(
                      'inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform',
                      demoCitizenEnabled ? 'translate-x-5' : 'translate-x-0'
                    )}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    Demo Admin Quick Account
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Allows Demo Admin testing inside the separated portal
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={demoAdminEnabled}
                  disabled={!isSuperAdmin || togglingDemo}
                  onClick={async () => {
                    setTogglingDemo(true);
                    try {
                      const next = !demoAdminEnabled;
                      await updateAdminPortalSettings({ demoAdminEnabled: next });
                      setDemoAdminEnabled(next);
                      toast(next ? 'Demo Admin account ENABLED.' : 'Demo Admin account DISABLED.', {
                        variant: 'success',
                      });
                      await loadData();
                    } catch (err) {
                      toast(err instanceof Error ? err.message : 'Toggle failed', {
                        variant: 'error',
                      });
                    } finally {
                      setTogglingDemo(false);
                    }
                  }}
                  className={clsx(
                    'relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-40',
                    demoAdminEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  )}
                >
                  <span
                    className={clsx(
                      'inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform',
                      demoAdminEnabled ? 'translate-x-5' : 'translate-x-0'
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Super Admin Public Website Shutdown / Restart Control */}
            <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Public Website Availability (Take Down / Restart)
                    </h3>
                    <span
                      className={clsx(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider',
                        siteEnabled
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
                      )}
                    >
                      {siteEnabled ? 'Online (Live)' : 'Offline (Taken Down)'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Take down the public home page &amp; citizen routes for maintenance, or restart
                    the website anytime. Admin &amp; Official portals always remain accessible.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {siteEnabled ? (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={!isSuperAdmin || togglingSite}
                      loading={togglingSite}
                      icon={<PowerOff className="h-4 w-4" />}
                      onClick={async () => {
                        setTogglingSite(true);
                        try {
                          await updateAdminPortalSettings({
                            siteEnabled: false,
                            siteOfflineMessage,
                          });
                          setSiteEnabled(false);
                          toast('Public website taken down (maintenance mode active).', {
                            variant: 'warning',
                          });
                          await loadData();
                        } catch (err) {
                          toast(err instanceof Error ? err.message : 'Action failed', {
                            variant: 'error',
                          });
                        } finally {
                          setTogglingSite(false);
                        }
                      }}
                    >
                      Take Down Website
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={!isSuperAdmin || togglingSite}
                      loading={togglingSite}
                      icon={<Power className="h-4 w-4" />}
                      onClick={async () => {
                        setTogglingSite(true);
                        try {
                          await updateAdminPortalSettings({
                            siteEnabled: true,
                          });
                          setSiteEnabled(true);
                          toast('Website restarted and live for all citizens!', {
                            variant: 'success',
                          });
                          await loadData();
                        } catch (err) {
                          toast(err instanceof Error ? err.message : 'Action failed', {
                            variant: 'error',
                          });
                        } finally {
                          setTogglingSite(false);
                        }
                      }}
                    >
                      Restart Website (Go Live)
                    </Button>
                  )}

                  {!siteEnabled && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!isSuperAdmin || togglingSite}
                      icon={<RotateCcw className="h-4 w-4" />}
                      onClick={async () => {
                        setTogglingSite(true);
                        try {
                          await updateAdminPortalSettings({ siteOfflineMessage });
                          toast('Maintenance notice updated.', { variant: 'success' });
                        } catch (err) {
                          toast(err instanceof Error ? err.message : 'Update failed', {
                            variant: 'error',
                          });
                        } finally {
                          setTogglingSite(false);
                        }
                      }}
                    >
                      Update Notice
                    </Button>
                  )}
                </div>
              </div>

              <Input
                label="Public Maintenance / Offline Notice"
                value={siteOfflineMessage}
                disabled={!isSuperAdmin}
                onChange={(e) => setSiteOfflineMessage(e.target.value)}
                placeholder="Suno Saathi is temporarily offline for scheduled maintenance."
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="lg">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                Portal Access, Google SSO &amp; ElevenLabs Voice
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Stored securely in Cloudflare D1 (`portal_settings`). Sensitive API keys never appear on GitHub or public APIs.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingSettings(true);
                  try {
                    const res = await updateAdminPortalSettings({
                      adminLoginPath: cfgLoginPath,
                      adminDomain: cfgDomain,
                      googleClientId: cfgGoogleClientId,
                      elevenLabsVoiceId: cfgElevenVoiceId,
                      ...(isSuperAdmin && cfgElevenApiKey.trim()
                        ? { elevenLabsApiKey: cfgElevenApiKey.trim() }
                        : {}),
                    });
                    setPortalMeta((prev) => (prev ? { ...prev, settings: res.settings } : null));
                    setCfgElevenApiKey('');
                    toast('Portal configuration saved to Cloudflare D1.', { variant: 'success' });
                    await loadData();
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Failed to save configuration', {
                      variant: 'error',
                    });
                  } finally {
                    setSavingSettings(false);
                  }
                }}
                className="space-y-4 text-sm"
              >
                <Input
                  label="Hidden Official/Admin Login Path"
                  required
                  value={cfgLoginPath}
                  onChange={(e) => setCfgLoginPath(e.target.value)}
                  placeholder="/official-portal-access"
                />
                <Input
                  label="Dedicated Official/Admin Domain"
                  value={cfgDomain}
                  onChange={(e) => setCfgDomain(e.target.value)}
                  placeholder="sunosaathi-admin.pages.dev"
                />
                <Input
                  label="Google OAuth Client ID (Cloudflare Google SSO)"
                  value={cfgGoogleClientId}
                  onChange={(e) => setCfgGoogleClientId(e.target.value)}
                  placeholder="xxxx.apps.googleusercontent.com"
                />
                <div>
                  <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                    Default ElevenLabs Soft Voice
                  </label>
                  <select
                    value={cfgElevenVoiceId}
                    onChange={(e) => setCfgElevenVoiceId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white"
                  >
                    {ELEVENLABS_SOFT_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} — {v.tone} ({v.id})
                      </option>
                    ))}
                  </select>
                </div>

                {isSuperAdmin && (
                  <Input
                    label={`ElevenLabs API Key ${portalMeta?.elevenLabsConfigured ? '(Configured ✓ — enter new key to replace)' : '(Not Set)'}`}
                    type="password"
                    value={cfgElevenApiKey}
                    onChange={(e) => setCfgElevenApiKey(e.target.value)}
                    placeholder="sk_... (stored privately in D1 / Cloudflare)"
                    icon={<KeyRound className="h-4 w-4" />}
                  />
                )}

                <Button type="submit" loading={savingSettings}>
                  Save Configuration to Cloudflare D1
                </Button>
              </form>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Cloudflare D1 Security &amp; Audit Feed
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {portalMeta?.databaseQuota || '10 GB Cloudflare D1 Free Storage Plan'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Private Database Isolation &amp; Storage Hygiene
                </p>
                <p>
                  D1 is reachable strictly inside signed Cloudflare Pages Functions (`users:{' '}
                  {portalMeta?.tables.users ?? 0}`, `complaints: {portalMeta?.tables.complaints ?? 0}`,
                  `audit_trail: {portalMeta?.tables.statusHistory ?? 0}`). PBKDF2-SHA256 password
                  hashing, HttpOnly cookies, HTTP security headers, automatic expired session purge,
                  and 30-day post-resolution report deletion protect citizen data.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Recent Super Admin / Security Events
                </h3>
                {portalMeta?.auditLogs && portalMeta.auditLogs.length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {portalMeta.auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {log.action}
                          </span>{' '}
                          <span className="text-slate-500 truncate">({log.target})</span>
                          <p className="text-[11px] text-slate-400">{log.actor_email}</p>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {new Date(log.created_at).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Security audit events will appear here after administrative changes.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* MODAL: VIEW COMPLAINT DETAIL */}
      <Modal
        open={showDetailModal}
        onOpenChange={setShowDetailModal}
        title={t('complaintDetails')}
        size="xl"
      >
        {selectedComplaint && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-bold text-primary-700 dark:text-primary-400">
                {selectedComplaint.complaintId}
              </span>
              <StatusBadge status={selectedComplaint.status} />
            </div>
            <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {selectedComplaint.description}
            </p>
            <p className="text-xs text-slate-500">Location: {selectedComplaint.locationText}</p>
            {selectedComplaint.photoUrl && (
              <img
                src={selectedComplaint.photoUrl}
                alt="Complaint attachment"
                className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
              />
            )}
            {statusHistory.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase text-slate-400">Audit Trail</p>
                {statusHistory.map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <span className="font-semibold capitalize">{h.status.replace('_', ' ')}</span>{' '}
                    &mdash; {h.note}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL: STATUS UPDATE */}
      <Modal
        open={showStatusModal}
        onOpenChange={setShowStatusModal}
        title={t('updateComplaintStatus')}
        size="md"
      >
        {selectedComplaint && (
          <StatusUpdateModal
            complaint={selectedComplaint}
            onConfirm={handleStatusChange}
            onCancel={() => setShowStatusModal(false)}
            updating={updatingStatus}
          />
        )}
      </Modal>

      {/* MODAL: EDIT COMPLAINT RECORD */}
      <Modal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        title={`Edit Record ${selectedComplaint?.complaintId || ''}`}
        size="md"
      >
        {selectedComplaint && (
          <EditComplaintRecordModal
            complaint={selectedComplaint}
            saving={updatingStatus}
            onCancel={() => setShowEditModal(false)}
            onSave={(updates) => void handleEditRecord(selectedComplaint.complaintId, updates)}
          />
        )}
      </Modal>

      {/* MODAL: ADD USER / OFFICIAL */}
      <Modal
        open={showAddUserModal}
        onOpenChange={setShowAddUserModal}
        title="Add Citizen, Department Official, or Admin"
        size="md"
      >
        <UserFormModal
          saving={savingUser}
          onCancel={() => setShowAddUserModal(false)}
          onSubmit={async (payload) => {
            setSavingUser(true);
            try {
              await createAdminUser({
                name: payload.name,
                email: payload.email,
                password: payload.password,
                role: payload.role,
                department: payload.role === 'official' ? payload.department : null,
                preferredLanguage: payload.preferredLanguage,
              });
              toast('User account created in Cloudflare D1.', { variant: 'success' });
              setShowAddUserModal(false);
              await loadData();
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Failed to add user', {
                variant: 'error',
              });
            } finally {
              setSavingUser(false);
            }
          }}
        />
      </Modal>

      {/* MODAL: EDIT USER SETTINGS */}
      <Modal
        open={!!editingUser}
        onOpenChange={(open) => !open && setEditingUser(null)}
        title={`Edit User Settings: ${editingUser?.name || ''}`}
        size="md"
      >
        {editingUser && (
          <UserFormModal
            initialUser={editingUser}
            saving={savingUser}
            onCancel={() => setEditingUser(null)}
            onSubmit={async (payload) => {
              setSavingUser(true);
              try {
                await updateAdminUser(editingUser.uid, {
                  name: payload.name,
                  role: payload.role,
                  department: payload.role === 'official' ? payload.department : null,
                  preferredLanguage: payload.preferredLanguage,
                  ...(payload.password.trim().length >= 6
                    ? { newPassword: payload.password.trim() }
                    : {}),
                });
                toast('User settings updated.', { variant: 'success' });
                setEditingUser(null);
                await loadData();
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Failed to update user', {
                  variant: 'error',
                });
              } finally {
                setSavingUser(false);
              }
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: 'blue' | 'yellow' | 'purple' | 'green' | 'red';
}) {
  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300',
    yellow: 'bg-yellow-100 dark:bg-yellow-950 text-yellow-600 dark:text-yellow-300',
    purple: 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300',
    green: 'bg-green-100 dark:bg-green-950 text-green-600 dark:text-green-300',
    red: 'bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-300',
  };

  return (
    <Card padding="sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-gray-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-slate-100 mt-1">{value}</p>
        </div>
        <div className={clsx('p-2.5 rounded-xl', colorClasses[color])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

function UserFormModal({
  initialUser,
  saving,
  onCancel,
  onSubmit,
}: {
  initialUser?: ManagedUserRecord;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (values: {
    name: string;
    email: string;
    password: string;
    role: 'citizen' | 'official' | 'admin';
    department: Exclude<DepartmentCode, 'all'>;
    preferredLanguage: Language;
  }) => void;
}) {
  const [name, setName] = useState(initialUser?.name || '');
  const [email, setEmail] = useState(initialUser?.email || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'citizen' | 'official' | 'admin'>(
    initialUser?.role || 'citizen'
  );
  const [department, setDepartment] = useState<Exclude<DepartmentCode, 'all'>>(
    initialUser?.department && initialUser.department !== 'all' ? initialUser.department : 'roads'
  );
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    initialUser?.preferredLanguage || 'en'
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, email, password, role, department, preferredLanguage });
      }}
      className="space-y-4 text-sm"
    >
      <Input
        label="Full Name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Full name"
      />
      {!initialUser && (
        <Input
          label="Email Address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
        />
      )}
      <Input
        label={initialUser ? 'Reset Password (optional, min 6 chars)' : 'Password (min 6 chars)'}
        type="password"
        required={!initialUser}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={initialUser ? 'Leave blank to keep existing password' : 'Enter password'}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'citizen' | 'official' | 'admin')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white"
          >
            <option value="citizen">Citizen</option>
            <option value="official">Department Official</option>
            <option value="admin">Portal Admin</option>
          </select>
        </div>

        <div>
          <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1">
            Preferred Language
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as Language)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white"
          >
            <option value="en">English (en)</option>
            <option value="hi">Hindi (hi)</option>
            <option value="ta">Tamil (ta)</option>
            <option value="te">Telugu (te)</option>
            <option value="bn">Bengali (bn)</option>
            <option value="mr">Marathi (mr)</option>
          </select>
        </div>
      </div>

      {role === 'official' && (
        <div>
          <label className="block font-medium text-gray-700 dark:text-slate-300 mb-1">
            Assigned Department
          </label>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value as Exclude<DepartmentCode, 'all'>)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white"
          >
            {DEPARTMENT_OPTIONS.map((dept) => (
              <option key={dept.code} value={dept.code}>
                {dept.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {initialUser ? 'Save User Settings' : 'Create User'}
        </Button>
      </div>
    </form>
  );
}

function StatusUpdateModal({
  complaint,
  onConfirm,
  onCancel,
  updating,
}: {
  complaint: Complaint;
  onConfirm: (
    complaintId: string,
    status: ComplaintStatus,
    note: string,
    rejectionReason?: string
  ) => void;
  onCancel: () => void;
  updating: boolean;
}) {
  const { t } = useLanguage();
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus>(complaint.status);
  const [note, setNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState(complaint.rejectionReason || '');
  const [validationError, setValidationError] = useState('');

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600 dark:text-slate-300">
        {t('updatingStatusFor')}{' '}
        <span className="font-mono font-bold text-gray-900 dark:text-slate-100">
          {complaint.complaintId}
        </span>
      </p>

      <div className="grid grid-cols-2 gap-2">
        {STATUS_ORDER.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setSelectedStatus(status);
              setValidationError('');
            }}
            className={clsx(
              'p-2.5 rounded-xl border-2 text-sm font-medium transition-all',
              selectedStatus === status
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                : 'border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200'
            )}
          >
            {statusLabels[status]}
          </button>
        ))}
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
        placeholder={t('internalNotePlaceholder')}
      />

      {selectedStatus === 'rejected' && (
        <textarea
          value={rejectionReason}
          onChange={(e) => {
            setRejectionReason(e.target.value);
            setValidationError('');
          }}
          rows={3}
          className="w-full px-3 py-2 text-sm border border-red-300 dark:border-red-800 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
          placeholder={t('rejectionReasonPlaceholder')}
        />
      )}

      {validationError && <p className="text-sm text-red-600">{validationError}</p>}

      <div className="pt-2 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={updating}>
          {t('cancel')}
        </Button>
        <Button
          type="button"
          variant={selectedStatus === 'rejected' ? 'danger' : 'primary'}
          onClick={() => {
            if (selectedStatus === 'rejected' && !rejectionReason.trim()) {
              setValidationError(t('rejectionReasonRequired'));
              return;
            }
            onConfirm(
              complaint.complaintId,
              selectedStatus,
              note,
              selectedStatus === 'rejected' ? rejectionReason : undefined
            );
          }}
          loading={updating}
        >
          {t('updateStatus')}
        </Button>
      </div>
    </div>
  );
}

function EditComplaintRecordModal({
  complaint,
  onSave,
  onCancel,
  saving,
}: {
  complaint: Complaint;
  onSave: (updates: {
    category: ComplaintCategory;
    description: string;
    locationText: string;
    status: ComplaintStatus;
    note: string;
  }) => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [category, setCategory] = useState<ComplaintCategory>(complaint.category);
  const [description, setDescription] = useState(complaint.description);
  const [locationText, setLocationText] = useState(complaint.locationText);
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status);
  const [note, setNote] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ category, description, locationText, status, note });
      }}
      className="space-y-4 text-sm"
    >
      <div>
        <label className="block font-medium text-gray-700 dark:text-slate-200 mb-1">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
        >
          {Object.entries(categoryNames).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block font-medium text-gray-700 dark:text-slate-200 mb-1">
          Description
        </label>
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
        />
      </div>
      <Input
        label="Location"
        required
        value={locationText}
        onChange={(e) => setLocationText(e.target.value)}
      />
      <div>
        <label className="block font-medium text-gray-700 dark:text-slate-200 mb-1">Status</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
        >
          {STATUS_ORDER.filter((s) => s !== 'rejected').map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </div>
      <Input
        label="Audit Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Official edit summary"
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          Save Record
        </Button>
      </div>
    </form>
  );
}
