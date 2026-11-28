import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  Plus,
  Search,
  Clock,
  CheckCircle,
  AlertTriangle,
  Mic,
  TrendingUp,
  LogIn,
  RefreshCw,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getComplaintsByUser, computeComplaintStats } from '../services/complaintService';
import type { Complaint } from '../types';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';
import { toast } from '../components/ui/Toast';

export function CitizenDashboard() {
  const { user, userProfile, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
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

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const userComplaints = await getComplaintsByUser();
      setComplaints(userComplaints);
      setStats(computeComplaintStats(userComplaints));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast(t('loadFailed'), { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    if (user) {
      void loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadData]);

  const getCategoryName = (category: string) => {
    const categories: Record<string, string> = {
      road_damage: t('roadDamage'),
      streetlight: t('streetlight'),
      water_supply: t('waterSupply'),
      garbage: t('garbage'),
    };
    return categories[category] || category;
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto text-center rounded-3xl">
        <Mic className="h-12 w-12 text-primary-600 dark:text-primary-400 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Sign In Required</h1>
        <p className="text-gray-600 dark:text-slate-300 mb-6">{t('loginRequired')}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/login">
            <Button icon={<LogIn className="h-4 w-4" />}>{t('login')}</Button>
          </Link>
          <Link to="/voice">
            <Button variant="secondary" icon={<Mic className="h-4 w-4" />}>
              {t('voiceAssistant')}
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 rounded-full mb-1.5">
            Main Activity Hub
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('welcomeBack')} {userProfile?.name || user.email?.split('@')[0] || t('citizen')}!
          </h1>
          <p className="text-sm text-gray-600 dark:text-slate-300 mt-0.5">{t('dashboardSubtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadData()}
            loading={loading}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            {t('refresh')}
          </Button>
        </div>
      </div>

      {/* Primary Hero Activity Card */}
      <div className="rounded-3xl bg-gradient-to-r from-primary-700 via-primary-600 to-teal-600 text-white p-6 sm:p-7 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-bold">
              Report a Civic Issue in Your Voice
            </h2>
            <p className="text-sm text-primary-100">
              Tap Speak Now to describe broken roads, streetlights, water supply, or garbage
              problems — or choose the step-by-step form.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link to="/voice">
              <Button
                size="lg"
                variant="secondary"
                className="w-full sm:w-auto bg-white text-primary-800 hover:bg-primary-50 shadow-sm"
                icon={<Mic className="h-5 w-5" />}
              >
                Lodge by Voice
              </Button>
            </Link>
            <Link to="/report">
              <Button
                size="lg"
                variant="ghost"
                className="w-full sm:w-auto text-white border border-white/30 hover:bg-white/10"
                icon={<Plus className="h-5 w-5" />}
              >
                Written Form
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Status Stats */}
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

      {/* Complaints List + Quick Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('recentComplaints')}</CardTitle>
            <CardDescription>{t('recentComplaintsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 p-3 animate-pulse">
                    <div className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/2 bg-gray-200 dark:bg-slate-800 rounded" />
                      <div className="h-3 w-1/3 bg-gray-200 dark:bg-slate-800 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : complaints.length === 0 ? (
              <div className="text-center py-10">
                <FileText className="h-12 w-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
                  {t('noComplaintsYet')}
                </h3>
                <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">{t('noComplaintsDesc')}</p>
                <Link to="/voice">
                  <Button icon={<Mic className="h-4 w-4" />}>{t('fileFirstComplaint')}</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {complaints.map((complaint) => (
                  <button
                    key={complaint.complaintId}
                    type="button"
                    onClick={() => navigate(`/track/${complaint.complaintId}`)}
                    className="w-full flex items-center justify-between gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/70 hover:bg-primary-50/40 dark:hover:bg-slate-800 transition-colors text-left border border-gray-100 dark:border-slate-700"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="shrink-0 h-10 w-10 rounded-xl bg-primary-100 dark:bg-primary-950/60 flex items-center justify-center mt-0.5">
                        <FileText className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-gray-900 dark:text-white text-sm">
                            {complaint.complaintId}
                          </span>
                          <span className="text-xs font-medium text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2 py-0.5 rounded-full">
                            {getCategoryName(complaint.category)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-slate-200 truncate mt-1">
                          {complaint.description}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{complaint.locationText}</span>
                        </p>
                        {complaint.latitude != null && complaint.longitude != null && (
                          <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                            GPS: {complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)}
                          </p>
                        )}
                        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mt-1">
                          Sent by:{' '}
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {complaint.submittedByName || userProfile?.name || user?.email || 'Citizen'}
                          </span>
                          {complaint.submittedByEmail ? ` (${complaint.submittedByEmail})` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={complaint.status} />
                      <ArrowRight className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('quickActions')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/voice" className="block">
                <Button
                  variant="secondary"
                  fullWidth
                  className="justify-start text-left"
                  icon={<Mic className="h-5 w-5 shrink-0" />}
                >
                  <div>
                    <div className="font-medium text-sm">{t('voiceComplaint')}</div>
                    <div className="text-xs text-gray-600 dark:text-slate-300 font-normal">
                      {t('voiceComplaintDesc')}
                    </div>
                  </div>
                </Button>
              </Link>
              <Link to="/report" className="block">
                <Button
                  variant="secondary"
                  fullWidth
                  className="justify-start text-left"
                  icon={<Plus className="h-5 w-5 shrink-0" />}
                >
                  <div>
                    <div className="font-medium text-sm">Written Form</div>
                    <div className="text-xs text-gray-600 dark:text-slate-300 font-normal">
                      Submit a complaint with the step-by-step form
                    </div>
                  </div>
                </Button>
              </Link>
              <Link to="/track" className="block">
                <Button
                  variant="secondary"
                  fullWidth
                  className="justify-start text-left"
                  icon={<Search className="h-5 w-5 shrink-0" />}
                >
                  <div>
                    <div className="font-medium text-sm">{t('trackComplaint')}</div>
                    <div className="text-xs text-gray-600 dark:text-slate-300 font-normal">
                      {t('trackComplaintDesc')}
                    </div>
                  </div>
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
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
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    yellow: 'bg-yellow-100 text-yellow-600 dark:bg-amber-950/60 dark:text-amber-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-950/60 dark:text-green-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400',
  };

  return (
    <Card padding="sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-gray-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className={clsx('p-2.5 rounded-xl', colorClasses[color])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}
