import { Link } from 'react-router-dom';
import { Mic, Search, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PermissionInitializer } from '../components/ui/PermissionInitializer';

export function LandingPage() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col">
      {/* Silent automated upfront permissions check */}
      <PermissionInitializer />

      {/* Clean, Comfortable, Modern Civic Portal Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8fafc] to-[#f4f6f9] dark:from-[#0b1526] dark:via-[#08101d] dark:to-[#070d18] border-b border-slate-200 dark:border-slate-800 py-14 sm:py-20 lg:py-24">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-primary-200/35 dark:bg-primary-800/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-200/25 dark:bg-emerald-900/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <span className="inline-block px-3.5 py-1 rounded-full bg-primary-50 dark:bg-primary-950/70 border border-primary-200/80 dark:border-primary-800 text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wider">
                Public Civic Grievance Portal
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.1]">
                Voice-Enabled Civic{' '}
                <span className="bg-gradient-to-r from-primary-700 to-emerald-700 dark:from-primary-300 dark:to-emerald-400 bg-clip-text text-transparent">
                  Grievance Redressal
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Report broken roads, streetlights, water supply issues, or sanitation problems
                naturally by voice, and follow resolution progress with your reference number.
              </p>

              {/* Clean 2-CTA layout (not cramped or clumsy) */}
              <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
                <Link to="/voice" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    fullWidth
                    className="px-7 shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                    icon={<Mic className="h-5 w-5" />}
                  >
                    Lodge Grievance by Voice
                  </Button>
                </Link>
                <Link to="/track" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    className="px-7 transition-all duration-200 hover:-translate-y-0.5"
                    icon={<Search className="h-5 w-5" />}
                  >
                    Track Grievance Status
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '120ms' }}>
              <div className="relative rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-700 shadow-2xl bg-slate-100 dark:bg-slate-900">
                <img
                  src="/images/modern-hero-voice.jpg"
                  alt="Citizen lodging a civic grievance with voice assistance"
                  className="w-full h-72 sm:h-[400px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Civic Service Areas */}
      <section className="py-16 bg-[#f4f6f9] dark:bg-[#070d18]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
              <img
                src="/images/modern-smart-city.jpg"
                alt="Clean modern urban neighbourhood infrastructure"
                className="w-full h-64 sm:h-80 object-cover"
              />
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Civic Service Departments
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mt-1.5">
                  Every report routes directly to the concerned municipal department for timely
                  resolution.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CategoryCard title={t('roadDamage')} description={t('roadDamageDesc')} />
                <CategoryCard title={t('streetlight')} description={t('streetlightDesc')} />
                <CategoryCard title={t('waterSupply')} description={t('waterSupplyDesc')} />
                <CategoryCard title={t('garbage')} description={t('garbageDesc')} />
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
                Simple, accessible across phones, tablets, and computers.
              </p>
            </div>
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 dark:text-primary-300 hover:underline"
            >
              <span>Prefer a written form?</span>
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
                Describe the issue in your everyday language—automatic language detection adapts
                effortlessly across Indian languages.
              </p>
            </Card>
            <Card variant="hover" padding="md" className="space-y-2 transition-transform duration-200 hover:-translate-y-1">
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>2. Confirm Location &amp; Photo</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Share ward/street details or GPS coordinates and optionally attach supporting photo
                evidence.
              </p>
            </Card>
            <Card variant="hover" padding="md" className="space-y-2 transition-transform duration-200 hover:-translate-y-1">
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>3. Track Until Solved</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Receive your tracking ID (<code className="font-mono">SS-2026-XXXXXX</code>) and
                follow progress as the assigned department resolves the case.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

function CategoryCard({ title, description }: { title: string; description: string }) {
  return (
    <Card
      variant="hover"
      padding="md"
      className="space-y-1.5 transition-all duration-200 hover:-translate-y-0.5"
    >
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">{description}</p>
    </Card>
  );
}
