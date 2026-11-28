import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import {
  fetchOfficialComplaints,
  fetchDepartmentNotifications,
  markNotificationRead,
  updateOfficialComplaintStatus,
  getStatusHistory,
} from '../services/complaintService';
import { markOfficialComplaintExamined } from '../services/aiService';
import type {
  Complaint,
  ComplaintStatus,
  DepartmentNotification,
  StatusHistoryEntry,
} from '../types';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { toast } from '../components/ui/Toast';

const STATUS_OPTIONS: ComplaintStatus[] = [
  'submitted',
  'under_review',
  'in_progress',
  'resolved',
  'rejected',
];

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  in_progress: 'In Progress',
  resolved: 'Resolved (Auto-Wipe in 30 Days)',
  rejected: 'Rejected',
};

export function OfficialDepartmentPage() {
  const { user, userProfile, loading: authLoading } = useAuth();
  const [departmentLabel, setDepartmentLabel] = useState('Assigned Department');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<DepartmentNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');

  const [inspectComplaint, setInspectComplaint] = useState<Complaint | null>(null);
  const [inspectHistory, setInspectHistory] = useState<StatusHistoryEntry[]>([]);
  const [actionComplaint, setActionComplaint] = useState<Complaint | null>(null);

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('under_review');
  const [note, setNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [wipeDataNow, setWipeDataNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isAuthorized = !!user && (userProfile?.role === 'official' || userProfile?.role === 'admin');

  const loadWorkspace = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      setLoading(true);
      const [compRes, notifRes] = await Promise.all([
        fetchOfficialComplaints(),
        fetchDepartmentNotifications(),
      ]);
      setDepartmentLabel(compRes.departmentLabel || 'Assigned Department');
      setComplaints(compRes.complaints);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to load department queue', {
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (isAuthorized) {
      void loadWorkspace();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAuthorized, authLoading, loadWorkspace]);

  const handleOpenInspect = async (complaint: Complaint) => {
    setInspectComplaint(complaint);
    if (complaint.status === 'submitted') {
      try {
        const res = await markOfficialComplaintExamined(complaint.complaintId);
        if (res.autoUpdated) {
          const updatedAt = res.updatedAt ? new Date(res.updatedAt) : new Date();
          setInspectComplaint((prev) =>
            prev && prev.complaintId === complaint.complaintId
              ? { ...prev, status: 'under_review', updatedAt }
              : prev
          );
          setComplaints((prev) =>
            prev.map((c) =>
              c.complaintId === complaint.complaintId
                ? { ...c, status: 'under_review', updatedAt }
                : c
            )
          );
          toast(`${complaint.complaintId} automatically moved to Under Review.`, {
            variant: 'info',
          });
        }
      } catch {
        // Non-blocking
      }
    }
    try {
      const history = await getStatusHistory(complaint.complaintId);
      setInspectHistory(history);
    } catch {
      setInspectHistory([]);
    }
  };

  const handleOpenAction = (complaint: Complaint, defaultWipe = false) => {
    setActionComplaint(complaint);
    setNextStatus(defaultWipe ? 'resolved' : complaint.status);
    setNote(defaultWipe ? 'Resolved and verified by department official.' : '');
    setRejectionReason(complaint.rejectionReason || '');
    setWipeDataNow(defaultWipe);
  };

  const handleNotificationClick = async (notif: DepartmentNotification) => {
    if (!notif.isRead) {
      await markNotificationRead(notif.id).catch(() => undefined);
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (notif.complaintId) {
      const target = complaints.find((c) => c.complaintId === notif.complaintId);
      if (target) {
        void handleOpenInspect(target);
      } else {
        toast(`Complaint ${notif.complaintId} has already been resolved and purged.`, {
          variant: 'info',
        });
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markNotificationRead('all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast('Department alerts marked as read.', { variant: 'success' });
    } catch {
      toast('Could not update notification status.', { variant: 'error' });
    }
  };

  const handleSubmitStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionComplaint) return;

    const effectiveStatus: ComplaintStatus = wipeDataNow ? 'resolved' : nextStatus;
    if (effectiveStatus === 'rejected' && !rejectionReason.trim()) {
      toast('Please specify a clear rejection reason.', { variant: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateOfficialComplaintStatus(
        actionComplaint.complaintId,
        effectiveStatus,
        note.trim(),
        {
          rejectionReason: effectiveStatus === 'rejected' ? rejectionReason.trim() : undefined,
          wipeDataNow,
        }
      );

      if (res.wiped) {
        toast(
          `Complaint ${actionComplaint.complaintId} marked solved and all photo/report data removed.`,
          { variant: 'success' }
        );
      } else if (effectiveStatus === 'resolved') {
        toast(
          `Complaint ${actionComplaint.complaintId} resolved. Photo cleared and record scheduled for 30-day purge.`,
          { variant: 'success' }
        );
      } else {
        toast(`Complaint ${actionComplaint.complaintId} updated.`, { variant: 'success' });
      }
      setActionComplaint(null);
      await loadWorkspace();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Status update failed', { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-700" />
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto text-center">
        <ShieldAlert className="h-12 w-12 text-red-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          Department Access Restricted
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          This workspace is reserved for verified department officials registered through the official portal.
        </p>
        <Link to="/">
          <Button variant="secondary">Return Home</Button>
        </Link>
      </Card>
    );
  }

  const filtered = complaints.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      c.complaintId.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.locationText.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchText && matchStatus;
  });

  const openCount = complaints.filter(
    (c) => c.status === 'submitted' || c.status === 'under_review'
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-400 mb-1">
            <Building2 className="h-3.5 w-3.5" />
            <span>{departmentLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Department Grievance Desk
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review incoming civic issues for your department and remove solved records once completed.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadWorkspace}
          icon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh Desk
        </Button>
      </div>

      {/* Live Department Notifications */}
      <Card padding="none" className="border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-primary-700 dark:text-primary-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Department Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-600 text-white">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 dark:text-primary-400 hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="px-5 py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
            No notifications for your department yet. New citizen reports will alert here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
            {notifications.slice(0, 10).map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => handleNotificationClick(notif)}
                className={clsx(
                  'w-full text-left px-5 py-3 flex items-start justify-between gap-4 transition-colors',
                  notif.isRead
                    ? 'bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900'
                    : 'bg-primary-50/50 dark:bg-primary-950/30 hover:bg-primary-50 dark:hover:bg-primary-950/50'
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {!notif.isRead && (
                      <span className="h-2 w-2 rounded-full bg-primary-600 shrink-0" />
                    )}
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {notif.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {notif.message}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {formatDate(notif.createdAt)}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <CardContent className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{openCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pending Review</p>
            </div>
          </CardContent>
        </Card>

        <Card padding="sm">
          <CardContent className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{inProgressCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Field Work In Progress</p>
            </div>
          </CardContent>
        </Card>

        <Card padding="sm">
          <CardContent className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{resolvedCount}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Solved (30-Day Retention)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search complaint ID, location, or description..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Complaint List */}
      {loading ? (
        <Card padding="lg" className="text-center text-sm text-slate-500">
          Loading department complaints...
        </Card>
      ) : filtered.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            All Caught Up
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            No pending complaints match your current filter. Solved complaints whose data was wiped are removed automatically.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((complaint) => (
            <Card key={complaint.complaintId} padding="md">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary-700 dark:text-primary-400">
                      {complaint.complaintId}
                    </span>
                    <StatusBadge status={complaint.status} size="sm" />
                    {complaint.purgeAfter && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Auto-purges {new Date(complaint.purgeAfter).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 line-clamp-2">
                    {complaint.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      Sent by: {complaint.submittedByName || complaint.userId}
                      {complaint.submittedByEmail ? ` (${complaint.submittedByEmail})` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {complaint.locationText}
                    </span>
                    {complaint.latitude != null && complaint.longitude != null && (
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">
                        ({complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)})
                      </span>
                    )}
                    <span>Filed {formatDate(complaint.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(complaint.latitude != null || complaint.locationText) && (
                    <a
                      href={
                        complaint.latitude != null && complaint.longitude != null
                          ? `https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`
                          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(complaint.locationText)}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Map</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenInspect(complaint)}
                    icon={<Eye className="h-4 w-4" />}
                  >
                    Inspect
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenAction(complaint, false)}
                  >
                    Update Status
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleOpenAction(complaint, true)}
                    icon={<Trash2 className="h-4 w-4" />}
                  >
                    Mark Solved &amp; Wipe
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Inspect Modal */}
      <Modal
        open={!!inspectComplaint}
        onOpenChange={(open) => !open && setInspectComplaint(null)}
        title={inspectComplaint ? `Complaint ${inspectComplaint.complaintId}` : 'Complaint Details'}
        size="lg"
      >
        {inspectComplaint && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={inspectComplaint.status} />
              <span className="text-xs text-slate-500">
                Updated {formatDate(inspectComplaint.updatedAt)}
              </span>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-400 mb-1">Description</h3>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                {inspectComplaint.description}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-400 mb-1">Location</h3>
              <p className="text-sm text-slate-800 dark:text-slate-200">
                {inspectComplaint.locationText}
              </p>
              {(inspectComplaint.latitude != null || inspectComplaint.locationText) && (
                <a
                  href={
                    inspectComplaint.latitude != null && inspectComplaint.longitude != null
                      ? `https://www.google.com/maps?q=${inspectComplaint.latitude},${inspectComplaint.longitude}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(inspectComplaint.locationText)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {inspectComplaint.latitude != null && inspectComplaint.longitude != null
                      ? `Open Exact GPS Pin on Map (${inspectComplaint.latitude.toFixed(4)}, ${inspectComplaint.longitude.toFixed(4)})`
                      : 'Open Location on Google Maps'}
                  </span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {inspectComplaint.photoUrl && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-400 mb-1">
                  Attached Evidence
                </h3>
                <img
                  src={inspectComplaint.photoUrl}
                  alt="Citizen complaint attachment"
                  className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                />
              </div>
            )}
            {inspectHistory.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-400 mb-2">Audit Trail</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {inspectHistory.map((h) => (
                    <div
                      key={h.id}
                      className="text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                    >
                      <span className="font-semibold capitalize">{h.status.replace('_', ' ')}</span>{' '}
                      &mdash; {h.note}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Update Status / Solve & Wipe Modal */}
      <Modal
        open={!!actionComplaint}
        onOpenChange={(open) => !open && setActionComplaint(null)}
        title={
          wipeDataNow
            ? `Solve & Wipe ${actionComplaint?.complaintId || ''}`
            : `Update Status: ${actionComplaint?.complaintId || ''}`
        }
        description={
          wipeDataNow
            ? 'Solving and wiping will immediately delete this complaint, its photo, status trail, and notifications from the portal.'
            : 'Move the complaint workflow forward or mark it resolved.'
        }
      >
        <form onSubmit={handleSubmitStatus} className="space-y-4">
          {!wipeDataNow && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          )}

          {nextStatus === 'rejected' && !wipeDataNow && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Rejection Reason *
              </label>
              <textarea
                required
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason why this report cannot be processed..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Official Resolution Note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Field team inspection or completion remarks..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 cursor-pointer">
            <input
              type="checkbox"
              checked={wipeDataNow}
              onChange={(e) => setWipeDataNow(e.target.checked)}
              className="mt-1"
            />
            <span className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
              <strong>Permanently remove complaint list item, photo, and related data now</strong>{' '}
              (if unchecked, resolving clears the photo immediately and auto-deletes the record after 30 days).
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setActionComplaint(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={wipeDataNow ? 'danger' : 'primary'}
              loading={submitting}
            >
              {wipeDataNow ? 'Confirm Solve & Wipe' : 'Save Status'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
