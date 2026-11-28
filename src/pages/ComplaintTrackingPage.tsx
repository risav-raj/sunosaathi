import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  RefreshCw,
  MapPin,
  Shield,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { trackComplaint } from '../services/complaintService';
import type {
  Complaint,
  ComplaintStatus,
  PublicComplaintTracking,
  StatusHistoryEntry,
} from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';

const TIMELINE_STEPS: ComplaintStatus[] = [
  'submitted',
  'under_review',
  'in_progress',
  'resolved',
];

export function ComplaintTrackingPage() {
  const { t, currentLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { complaintId } = useParams<{ complaintId: string }>();

  const [fullComplaint, setFullComplaint] = useState<Complaint | null>(null);
  const [fullHistory, setFullHistory] = useState<StatusHistoryEntry[]>([]);
  const [publicView, setPublicView] = useState<PublicComplaintTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchId, setSearchId] = useState(complaintId || '');

  const fetchComplaint = useCallback(
    async (id: string) => {
      const normalized = id.trim().toUpperCase();
      if (!normalized) return;

      setLoading(true);
      setError('');
      try {
        const result = await trackComplaint(normalized);
        if (!result) {
          setFullComplaint(null);
          setFullHistory([]);
          setPublicView(null);
          setError(t('complaintNotFound'));
          return;
        }

        if (result.kind === 'full') {
          setFullComplaint(result.complaint);
          setFullHistory(result.history);
          setPublicView(null);
        } else {
          setFullComplaint(null);
          setFullHistory([]);
          setPublicView(result.tracking);
        }
      } catch (err) {
        console.error('Failed to fetch complaint:', err);
        setError(t('loadFailed'));
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    if (complaintId) {
      setSearchId(complaintId.toUpperCase());
      void fetchComplaint(complaintId);
    } else {
      setFullComplaint(null);
      setPublicView(null);
      setError('');
      setLoading(false);
    }
  }, [complaintId, fetchComplaint]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchId.trim().toUpperCase();
    if (trimmed) {
      navigate(`/track/${trimmed}`);
    }
  };

  const getCategoryName = (category: string) => {
    const categories: Record<string, string> = {
      road_damage: t('roadDamage'),
      streetlight: t('streetlight'),
      water_supply: t('waterSupply'),
      garbage: t('garbage'),
    };
    return categories[category] || category;
  };

  const getStatusLabel = (status: ComplaintStatus) => {
    const map: Record<ComplaintStatus, string> = {
      submitted: t('submitted'),
      under_review: t('underReview'),
      in_progress: t('inProgress'),
      resolved: t('resolved'),
      rejected: t('rejected'),
    };
    return map[status] || status;
  };

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat(currentLanguage === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

  const activeData = fullComplaint || publicView;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(user ? '/dashboard' : '/')}
          className="p-2 rounded-lg text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
            {t('trackComplaint')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-slate-400">{t('trackComplaintSubtitle')}</p>
        </div>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSearch} className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <Input
              label={t('complaintId')}
              placeholder="SS-2026-100001"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value.toUpperCase())}
              className="flex-1"
            />
            <Button type="submit" icon={<Search className="h-4 w-4" />} loading={loading}>
              {t('search')}
            </Button>
          </div>
        </form>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-center gap-2 text-red-700 dark:text-red-300 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !activeData && (
          <div className="space-y-4 animate-pulse">
            <div className="h-6 w-1/3 bg-gray-200 dark:bg-slate-800 rounded" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-16 bg-gray-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-16 bg-gray-200 dark:bg-slate-800 rounded-xl" />
            </div>
          </div>
        )}

        {activeData && (
          <div className="space-y-6">
            {publicView && (
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                <Shield className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-300" />
                <span>
                  Sanitized Public Tracking View — Personal details and attached photos are
                  visible only to the complaint owner and authorized admins.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="font-mono text-xl font-bold text-primary-700 dark:text-primary-400">
                    {activeData.complaintId}
                  </span>
                  <StatusBadge status={activeData.status} size="lg" />
                </div>
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  {t('submittedOn')} {formatDate(activeData.createdAt)}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => complaintId && void fetchComplaint(complaintId)}
                loading={loading}
                icon={<RefreshCw className="h-4 w-4" />}
              >
                {t('refresh')}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl">
                <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">{t('category')}</p>
                <p className="font-semibold text-gray-900 dark:text-slate-100">
                  {getCategoryName(activeData.category)}
                </p>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl">
                <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">{t('status')}</p>
                <p className="font-semibold text-gray-900 dark:text-slate-100">
                  {getStatusLabel(activeData.status)}
                </p>
              </div>
            </div>

            {fullComplaint && (
              <>
                <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl">
                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">Sent By User</p>
                  <p className="font-semibold text-gray-900 dark:text-slate-100">
                    {fullComplaint.submittedByName || 'Registered Citizen'}
                    {fullComplaint.submittedByEmail && (
                      <span className="ml-1.5 font-normal text-sm text-gray-500 dark:text-slate-400">
                        ({fullComplaint.submittedByEmail})
                      </span>
                    )}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl">
                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">{t('description')}</p>
                  <p className="text-gray-900 dark:text-slate-100 whitespace-pre-wrap">
                    {fullComplaint.description}
                  </p>
                </div>
              </>
            )}

            <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl flex items-start gap-3">
              <MapPin className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs text-gray-500 dark:text-slate-400">{t('location')}</p>
                <p className="text-gray-900 dark:text-slate-100">
                  {fullComplaint ? fullComplaint.locationText : publicView?.locationSummary}
                </p>
                {fullComplaint?.latitude != null && fullComplaint?.longitude != null && (
                  <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    GPS Coordinates: {fullComplaint.latitude.toFixed(6)}, {fullComplaint.longitude.toFixed(6)}
                    {' · '}
                    <a
                      href={`https://www.google.com/maps?q=${fullComplaint.latitude},${fullComplaint.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-sans font-semibold"
                    >
                      View on Map
                    </a>
                  </p>
                )}
              </div>
            </div>

            {fullComplaint?.photoUrl && (
              <div className="p-4 bg-gray-50 dark:bg-slate-800/70 rounded-xl">
                <p className="text-xs text-gray-500 dark:text-slate-400 mb-2">{t('photo')}</p>
                <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-900">
                  <img
                    src={fullComplaint.photoUrl}
                    alt={t('complaintPhoto')}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {activeData.status === 'rejected' && activeData.rejectionReason && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-sm text-red-900 dark:text-red-200">
                <p className="font-semibold mb-1">{t('rejectionReason')}</p>
                <p>{activeData.rejectionReason}</p>
              </div>
            )}

            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary-600" />
                <span>{t('statusTimeline')}</span>
              </h2>

              <div className="space-y-4">
                {(activeData.status === 'rejected'
                  ? (['submitted', 'under_review', 'rejected'] as ComplaintStatus[])
                  : TIMELINE_STEPS
                ).map((stepStatus, idx, list) => {
                  const historyItems = fullComplaint
                    ? fullHistory.filter((h) => h.status === stepStatus)
                    : (publicView?.history || []).filter((h) => h.status === stepStatus);
                  const latestItem = historyItems[historyItems.length - 1];
                  const currentIdx = list.indexOf(activeData.status);
                  const isCompleted =
                    activeData.status === 'resolved' ? true : currentIdx >= 0 && idx < currentIdx;
                  const isCurrent = activeData.status === stepStatus;
                  const isRejected =
                    stepStatus === 'rejected' && activeData.status === 'rejected';

                  return (
                    <div key={stepStatus} className="status-step">
                      <div
                        className={clsx(
                          'shrink-0 w-5 h-5 rounded-full border-2 z-10 flex items-center justify-center mt-0.5',
                          isRejected
                            ? 'bg-red-600 border-red-600 text-white'
                            : isCompleted
                              ? 'bg-green-500 border-green-500 text-white'
                              : isCurrent
                                ? 'bg-primary-600 border-primary-600 text-white'
                                : 'bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700'
                        )}
                      >
                        {(isCompleted || isCurrent) && <CheckCircle className="h-3 w-3" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={clsx(
                              'font-medium text-sm',
                              isCurrent || isCompleted
                                ? 'text-gray-900 dark:text-slate-100'
                                : 'text-gray-500 dark:text-slate-400'
                            )}
                          >
                            {getStatusLabel(stepStatus)}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] px-2 py-0.5 bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 rounded-full font-medium">
                              {t('current')}
                            </span>
                          )}
                        </div>
                        {latestItem && (
                          <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">
                            {formatDate(
                              'createdAt' in latestItem ? latestItem.createdAt : latestItem.updatedAt
                            )}{' '}
                            {latestItem.note ? `— ${latestItem.note}` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {!loading && !activeData && !error && (
          <div className="text-center py-10">
            <FileText className="h-12 w-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-slate-100 mb-1">
              {t('enterComplaintId')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              {t('enterComplaintIdDesc')}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
