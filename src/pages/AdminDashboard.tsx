import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Edit,
  Eye,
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
  Pencil,
  BookOpen,
  Settings,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminPortalSettings,
  updateAdminPortalSettings,
  type AdminPortalSettingsResponse,
} from '../services/aiService';
import {
  getAllComplaints,
  computeComplaintStats,
  updateComplaintStatus,
  editAdminComplaint,
  getStatusHistory,
} from '../services/complaintService';
import type { Complaint, ComplaintCategory, ComplaintStatus, StatusHistoryEntry } from '../types';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { toast } from '../components/ui/Toast';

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

export function AdminDashboard() {
  const { t, currentLanguage } = useLanguage();
  const { user, userProfile, loading: authLoading } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    underReview: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEditGuide, setShowEditGuide] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [portalMeta, setPortalMeta] = useState<AdminPortalSettingsResponse | null>(null);
  const [cfgLoginPath, setCfgLoginPath] = useState('/official-portal-access');
  const [cfgDomain, setCfgDomain] = useState('sunosaathi-admin.pages.dev');
  const [cfgGoogleClientId, setCfgGoogleClientId] = useState('');
  const [cfgElevenVoiceId, setCfgElevenVoiceId] = useState('EXAVITQu4vr4xnSDxMaL');
  const [savingSettings, setSavingSettings] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const isAdmin = !!user && userProfile?.role === 'admin';

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoading(true);
      const [allComplaints, meta] = await Promise.all([
        getAllComplaints(),
        fetchAdminPortalSettings().catch(() => null),
      ]);
      setComplaints(allComplaints);
      setStats(computeComplaintStats(allComplaints));
      if (meta) {
        setPortalMeta(meta);
        const pathRow = meta.settings.find((s) => s.setting_key === 'admin_login_path');
        const domRow = meta.settings.find((s) => s.setting_key === 'admin_domain');
        const gidRow = meta.settings.find((s) => s.setting_key === 'google_client_id');
        const vidRow = meta.settings.find((s) => s.setting_key === 'elevenlabs_voice_id');
        if (pathRow) setCfgLoginPath(pathRow.setting_value);
        if (domRow) setCfgDomain(domRow.setting_value);
        if (gidRow) setCfgGoogleClientId(gidRow.setting_value);
        if (vidRow) setCfgElevenVoiceId(vidRow.setting_value);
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
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/">
            <Button variant="secondary">Return to Public Portal</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const filteredComplaints = complaints.filter((complaint) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      complaint.complaintId.toLowerCase().includes(q) ||
      complaint.description.toLowerCase().includes(q) ||
      complaint.locationText.toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'all' || complaint.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || complaint.category === categoryFilter;

    let matchesDate = true;
    if (dateRange.start) {
      matchesDate = matchesDate && complaint.createdAt >= new Date(dateRange.start);
    }
    if (dateRange.end) {
      const endDate = new Date(dateRange.end);
      endDate.setHours(23, 59, 59, 999);
      matchesDate = matchesDate && complaint.createdAt <= endDate;
    }

    return matchesSearch && matchesStatus && matchesCategory && matchesDate;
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
    if (!user) return;
    setUpdatingStatus(true);
    try {
      await updateComplaintStatus(complaintId, newStatus, note, rejectionReason);
      toast(`Complaint ${complaintId} updated to ${statusLabels[newStatus]}`, {
        variant: 'success',
      });
      await loadData();
      if (selectedComplaint?.complaintId === complaintId) {
        const history = await getStatusHistory(complaintId);
        setStatusHistory(history);
        setSelectedComplaint((prev) =>
          prev
            ? {
                ...prev,
                status: newStatus,
                rejectionReason: newStatus === 'rejected' ? rejectionReason || null : null,
              }
            : null
        );
      }
      setShowStatusModal(false);
    } catch (error) {
      console.error('Failed to update status:', error);
      toast('Failed to update status in Cloudflare D1', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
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

  const openStatusModal = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setShowStatusModal(true);
  };

  const openEditRecordModal = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setShowEditModal(true);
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
      toast(`Record ${complaintId} updated in Cloudflare D1`, { variant: 'success' });
      setShowEditModal(false);
      await loadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to edit record', { variant: 'error' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {t('adminDashboard')}
            </h1>
            {portalMeta?.databaseConfirmed && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Database className="h-3.5 w-3.5" />
                Database Confirmed ({portalMeta.tables.complaints} Records)
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t('adminDashboardSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowEditGuide((v) => !v)}
            icon={<BookOpen className="h-4 w-4" />}
          >
            {showEditGuide ? 'Hide Guide' : 'How to Edit Data'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowSettingsModal(true)}
            icon={<Settings className="h-4 w-4" />}
          >
            Portal Access Settings
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadData()}
            icon={<RefreshCw className="h-4 w-4" />}
            loading={loading}
          >
            {t('refresh')}
          </Button>
        </div>
      </div>

      {showEditGuide && (
        <Card className="border-primary-200 dark:border-primary-900">
          <CardContent className="text-sm text-gray-700 dark:text-slate-300 space-y-2">
            <p className="font-bold text-gray-900 dark:text-white">
              How to Edit Admin &amp; Complaint Data (Cloudflare D1)
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Click the <strong>Pencil (Edit Record)</strong> icon on any row to edit category,
                description, location, or status directly in Cloudflare D1.
              </li>
              <li>
                Click <strong>Done (✓)</strong> on any open row to mark the issue Resolved in 1
                click with an automatic timestamped audit entry.
              </li>
              <li>
                Click the <strong>Status</strong> icon to set Under Review, In Progress, Resolved,
                or Rejected (with mandatory reason).
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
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
        <StatCard
          title={t('resolved')}
          value={stats.resolved}
          icon={CheckCircle}
          color="green"
        />
        <StatCard title={t('rejected')} value={stats.rejected} icon={AlertTriangle} color="red" />
      </div>

      <Card padding="none">
        <CardContent className="p-0">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={t('searchComplaints')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                icon={<Filter className="h-4 w-4" />}
              >
                {t('filters')}
              </Button>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
                className="px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
              >
                <option value="all">{t('allStatus')}</option>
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
                <option value="all">{t('allCategories')}</option>
                {Object.entries(categoryNames).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showFilters && (
            <div className="px-4 py-3 border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 flex flex-col sm:flex-row items-end gap-3">
              <div className="flex-1 grid grid-cols-2 gap-2 w-full">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">
                    From
                  </label>
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange((prev) => ({ ...prev, start: e.target.value }))}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">
                    To
                  </label>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange((prev) => ({ ...prev, end: e.target.value }))}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                  setDateRange({ start: '', end: '' });
                }}
              >
                {t('clearFilters')}
              </Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('complaintId')}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('category')}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('location')}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('status')}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('submittedCol')}
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase">
                    {t('actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-gray-500 dark:text-slate-400"
                    >
                      {t('loading')}
                    </td>
                  </tr>
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-gray-500 dark:text-slate-400"
                    >
                      {t('noComplaintsFound')}
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((complaint) => (
                    <tr
                      key={complaint.complaintId}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-mono text-sm font-semibold text-gray-900 dark:text-slate-100">
                        {complaint.complaintId}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800 dark:text-slate-200">
                        {categoryNames[complaint.category] || complaint.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-400 truncate max-w-xs">
                        {complaint.locationText}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={complaint.status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 dark:text-slate-400">
                        {formatDate(complaint.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void openDetailModal(complaint)}
                            icon={<Eye className="h-4 w-4" />}
                            aria-label="View details"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditRecordModal(complaint)}
                            icon={<Pencil className="h-4 w-4" />}
                            aria-label="Edit complaint record"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openStatusModal(complaint)}
                            icon={<Edit className="h-4 w-4" />}
                            aria-label="Update status"
                          />
                          {complaint.status !== 'resolved' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                              onClick={() =>
                                void handleStatusChange(
                                  complaint.complaintId,
                                  'resolved',
                                  'Marked Done by Official'
                                )
                              }
                              icon={<CheckCircle2 className="h-4 w-4" />}
                              aria-label="Mark Done"
                              title="Mark issue Done (Resolved)"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-500 dark:text-slate-400">
            {t('showing')} {filteredComplaints.length} {t('of')} {complaints.length}{' '}
            {t('complaints')}
          </div>
        </CardContent>
      </Card>

      <Modal
        open={showDetailModal}
        onOpenChange={setShowDetailModal}
        title={t('complaintDetails')}
        size="xl"
      >
        {selectedComplaint && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-primary-700 dark:text-primary-400">
                  {selectedComplaint.complaintId}
                </span>
                <StatusBadge status={selectedComplaint.status} size="lg" />
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowDetailModal(false);
                  openStatusModal(selectedComplaint);
                }}
                icon={<Edit className="h-4 w-4" />}
              >
                {t('updateStatus')}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-slate-800/70 p-4 rounded-xl">
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">{t('category')}</p>
                <p className="font-medium text-gray-900 dark:text-slate-100">
                  {categoryNames[selectedComplaint.category] || selectedComplaint.category}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">{t('citizenId')}</p>
                <p className="font-mono text-xs text-gray-900 dark:text-slate-200">
                  {selectedComplaint.userId}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">{t('language')}</p>
                <p className="font-medium text-gray-900 dark:text-slate-100">
                  {selectedComplaint.preferredLanguage}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">{t('submittedOn')}</p>
                <p className="font-medium text-gray-900 dark:text-slate-100">
                  {formatDate(selectedComplaint.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1">
                {t('description')}
              </p>
              <p className="text-gray-800 dark:text-slate-200 whitespace-pre-wrap">
                {selectedComplaint.description}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {t('location')}
              </p>
              <p className="text-gray-800 dark:text-slate-200">{selectedComplaint.locationText}</p>
              {selectedComplaint.latitude != null && selectedComplaint.longitude != null && (
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  GPS: {selectedComplaint.latitude.toFixed(6)},{' '}
                  {selectedComplaint.longitude.toFixed(6)}
                </p>
              )}
            </div>

            {selectedComplaint.rejectionReason && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-900 dark:text-red-200">
                <p className="font-semibold text-xs uppercase mb-1">{t('rejectionReason')}</p>
                <p>{selectedComplaint.rejectionReason}</p>
              </div>
            )}

            {selectedComplaint.photoUrl && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1">
                  {t('photo')}
                </p>
                <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800">
                  <img
                    src={selectedComplaint.photoUrl}
                    alt="Complaint evidence"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-2">
                {t('statusTimeline')}
              </p>
              <div className="space-y-2">
                {statusHistory.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-slate-400">No history entries yet.</p>
                ) : (
                  statusHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-700 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-gray-900 dark:text-slate-100">
                        <span>{statusLabels[entry.status]}</span>
                        <span className="text-gray-500 dark:text-slate-400">
                          {formatDate(entry.createdAt)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-gray-600 dark:text-slate-300 mt-1">{entry.note}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={showStatusModal}
        onOpenChange={setShowStatusModal}
        title={t('updateStatus')}
        size="md"
      >
        {selectedComplaint && (
          <StatusUpdateModal
            complaint={selectedComplaint}
            onConfirm={(id, st, note, reason) => void handleStatusChange(id, st, note, reason)}
            onCancel={() => setShowStatusModal(false)}
            updating={updatingStatus}
          />
        )}
      </Modal>

      <Modal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        title={`Edit Admin Data — ${selectedComplaint?.complaintId || ''}`}
        size="md"
      >
        {selectedComplaint && (
          <EditComplaintRecordModal
            complaint={selectedComplaint}
            onSave={(updates) => void handleEditRecord(selectedComplaint.complaintId, updates)}
            onCancel={() => setShowEditModal(false)}
            saving={updatingStatus}
          />
        )}
      </Modal>

      <Modal
        open={showSettingsModal}
        onOpenChange={setShowSettingsModal}
        title="Admin Domain & Login URL Configuration (Cloudflare D1)"
        size="md"
      >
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
              });
              setPortalMeta((prev) => (prev ? { ...prev, settings: res.settings } : null));
              toast('Portal access configuration saved to Cloudflare D1.', { variant: 'success' });
              setShowSettingsModal(false);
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
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
              Hidden Admin Login Path (D1: portal_settings.admin_login_path)
            </label>
            <input
              type="text"
              required
              value={cfgLoginPath}
              onChange={(e) => setCfgLoginPath(e.target.value)}
              placeholder="/official-portal-access"
              className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
              Dedicated Admin Domain (D1: portal_settings.admin_domain)
            </label>
            <input
              type="text"
              value={cfgDomain}
              onChange={(e) => setCfgDomain(e.target.value)}
              placeholder="sunosaathi-admin.pages.dev"
              className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
              Google OAuth Client ID (for Sign in with Google)
            </label>
            <input
              type="text"
              value={cfgGoogleClientId}
              onChange={(e) => setCfgGoogleClientId(e.target.value)}
              placeholder="xxxx.apps.googleusercontent.com"
              className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
              ElevenLabs Soft Voice ID
            </label>
            <input
              type="text"
              value={cfgElevenVoiceId}
              onChange={(e) => setCfgElevenVoiceId(e.target.value)}
              placeholder="EXAVITQu4vr4xnSDxMaL"
              className="w-full px-3 py-2 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Update manually via Cloudflare D1 CLI:
            </p>
            <code className="block font-mono text-[11px] break-all">
              npx wrangler d1 execute sunosaathi-db --remote --command=&quot;UPDATE portal_settings
              SET setting_value=&apos;/your-login-path&apos; WHERE
              setting_key=&apos;admin_login_path&apos;;&quot;
            </code>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowSettingsModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingSettings}>
              Save Settings to D1
            </Button>
          </div>
        </form>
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

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
          {t('newStatus')}
        </label>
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
                  : 'border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 text-gray-700 dark:text-slate-200'
              )}
            >
              {statusLabels[status]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
          {t('internalNote')}
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder={t('internalNotePlaceholder')}
        />
      </div>

      {selectedStatus === 'rejected' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
            {t('rejectionReason')} *
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => {
              setRejectionReason(e.target.value);
              setValidationError('');
            }}
            rows={3}
            className="w-full px-3 py-2 text-sm border border-red-300 dark:border-red-800 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder={t('rejectionReasonPlaceholder')}
          />
        </div>
      )}

      {validationError && <p className="text-sm text-red-600 dark:text-red-400">{validationError}</p>}

      <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={updating}>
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
      <div>
        <label className="block font-medium text-gray-700 dark:text-slate-200 mb-1">Location</label>
        <input
          type="text"
          required
          value={locationText}
          onChange={(e) => setLocationText(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
        />
      </div>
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
      <div>
        <label className="block font-medium text-gray-700 dark:text-slate-200 mb-1">
          Audit Note
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Official edit summary"
          className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          Save Record to D1
        </Button>
      </div>
    </form>
  );
}
