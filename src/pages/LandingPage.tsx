import { Link } from 'react-router-dom';
import {
  Mic,
  Search,
  FilePlus2,
  Construction,
  Lightbulb,
  Droplets,
  Trash2,
  CheckCircle2,
  LogIn,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PermissionInitializer } from '../components/ui/PermissionInitializer';

export function LandingPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="flex flex-col">
      {/* Automated Landing Page Device Permissions (Mic, Location, Alerts) */}
      <PermissionInitializer />

      {/* Modern Responsive Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8fafc] to-[#f4f6f9] dark:from-[#0b1526] dark:via-[#08101d] dark:to-[#070d18] border-b border-slate-200 dark:border-slate-800 py-12 sm:py-16 lg:py-20">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary-200/40 dark:bg-primary-800/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-200/30 dark:bg-emerald-900/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-50/90 dark:bg-primary-950/70 border border-primary-200 dark:border-primary-800 text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wider shadow-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Public Civic Grievance Portal</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.08]">
                Voice-Enabled Civic{' '}
                <span className="bg-gradient-to-r from-primary-700 to-emerald-700 dark:from-primary-300 dark:to-emerald-400 bg-clip-text text-transparent">
                  Grievance Redressal
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Report broken roads, streetlights, water supply issues, or sanitation problems
                naturally by voice in any spoken language, and track resolution online with an
                official reference ID.
              </p>

              {/* Primary Service CTAs */}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
                <Link to="/voice" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    fullWidth
                    className="shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                    icon={<Mic className="h-5 w-5" />}
                  >
                    Lodge Grievance by Voice
                  </Button>
                </Link>
                <Link to="/report" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    className="transition-all duration-200 hover:-translate-y-0.5"
                    icon={<FilePlus2 className="h-5 w-5" />}
                  >
                    File Written Complaint
                  </Button>
                </Link>
                <Link to="/track" className="w-full sm:w-auto">
                  <Button variant="ghost" size="lg" fullWidth icon={<Search className="h-5 w-5" />}>
                    Track Status
                  </Button>
                </Link>
                {!user && (
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button variant="ghost" size="lg" fullWidth icon={<LogIn className="h-5 w-5" />}>
                      Citizen Sign In
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 animate-fade-up" style={{ animationDelay: '120ms' }}>
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-2xl bg-slate-100 dark:bg-slate-900 animate-float-slow">
                <img
                  src="/images/modern-hero-voice.jpg"
                  alt="Citizen lodging a civic grievance with voice assistance"
                  className="w-full h-72 sm:h-96 object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Civic Service Categories */}
      <section className="py-14 sm:py-16 bg-[#f4f6f9] dark:bg-[#070d18]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg transition-transform duration-300 hover:scale-[1.01]">
              <img
                src="/images/modern-smart-city.jpg"
                alt="Clean modern urban neighbourhood infrastructure"
                className="w-full h-64 sm:h-80 object-cover"
              />
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Civic Grievance Categories
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mt-1.5">
                  Speak naturally or select a category to file your request in under a minute.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CategoryCard
                  title={t('roadDamage')}
                  description={t('roadDamageDesc')}
                  icon={Construction}
                  colorClass="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                />
                <CategoryCard
                  title={t('streetlight')}
                  description={t('streetlightDesc')}
                  icon={Lightbulb}
                  colorClass="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                />
                <CategoryCard
                  title={t('waterSupply')}
                  description={t('waterSupplyDesc')}
                  icon={Droplets}
                  colorClass="bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                />
                <CategoryCard
                  title={t('garbage')}
                  description={t('garbageDesc')}
                  icon={Trash2}
                  colorClass="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean 3-Step Citizen Procedure */}
      <section className="py-14 bg-white dark:bg-[#0b1526] border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                How Citizen Reporting Works
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Accessible across mobile phones, tablets, and desktops.
              </p>
            </div>
            <Link
              to="/voice"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 dark:text-primary-300 hover:underline"
            >
              <span>Start Now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card variant="hover" padding="md" className="space-y-2 transition-transform duration-200 hover:-translate-y-1">
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>1. Speak Naturally</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Describe the civic problem in your everyday language—automatic language prediction
                handles English, Hindi, Hinglish, Bhojpuri, and Maithili seamlessly.
              </p>
            </Card>
            <Card variant="hover" padding="md" className="space-y-2 transition-transform duration-200 hover:-translate-y-1">
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>2. Confirm Location &amp; Photo</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Share street/ward details or automatic GPS location and optionally upload photo
                evidence.
              </p>
            </Card>
            <Card variant="hover" padding="md" className="space-y-2 transition-transform duration-200 hover:-translate-y-1">
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>3. Track Resolution Online</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Receive your reference number (<code className="font-mono">SS-2026-XXXXXX</code>)
                immediately and check live resolution milestones anytime.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

function CategoryCard({
  title,
  description,
  icon: Icon,
  colorClass,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
}) {
  return (
    <Card
      variant="hover"
      padding="sm"
      className="flex items-start gap-3 transition-all duration-200 hover:-translate-y-0.5"
    >
      <div
        className={clsx(
          'inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0',
          colorClass
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">{description}</p>
      </div>
    </Card>
  );
}
