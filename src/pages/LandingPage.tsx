import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Lock,
  Mic,
  Palette,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PermissionInitializer } from '../components/ui/PermissionInitializer';

export function LandingPage() {
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();

  const signedInDestination =
    userProfile?.role === 'admin'
      ? '/admin'
      : userProfile?.role === 'official'
        ? '/official'
        : '/voice';

  return (
    <div className="flex flex-col">
      {/* Silent automated upfront permissions check */}
      <PermissionInitializer />

      {/* Animated Intro Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8fafc] to-[#f4f6f9] dark:from-[#0b1526] dark:via-[#08101d] dark:to-[#070d18] border-b border-slate-200 dark:border-slate-800 py-14 sm:py-20 lg:py-24">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-primary-200/35 dark:bg-primary-800/20 blur-3xl animate-float-slow" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-200/25 dark:bg-emerald-900/20 blur-3xl animate-float-slow" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-50 dark:bg-primary-950/70 border border-primary-200/80 dark:border-primary-800 text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Welcome to Suno Saathi</span>
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.1]">
                Voice-First Civic{' '}
                <span className="bg-gradient-to-r from-primary-700 to-emerald-700 dark:from-primary-300 dark:to-emerald-400 bg-clip-text text-transparent">
                  Grievance Assistant
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Suno Saathi connects citizens with municipal departments through natural voice
                reporting and automatic language understanding. Register a free citizen account or
                sign in to speak directly with the assistant and track every issue until resolved.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                {user ? (
                  <Link to={signedInDestination} className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      fullWidth
                      className="px-7 shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                      icon={<Mic className="h-5 w-5" />}
                    >
                      Open Voice Home
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="w-full sm:w-auto">
                      <Button
                        size="lg"
                        fullWidth
                        className="px-7 shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                        icon={<UserPlus className="h-5 w-5" />}
                      >
                        Register New Account
                      </Button>
                    </Link>
                    <Link to="/login" className="w-full sm:w-auto">
                      <Button
                        variant="secondary"
                        size="lg"
                        fullWidth
                        className="px-7 transition-all duration-200 hover:-translate-y-0.5"
                        icon={<ArrowRight className="h-5 w-5" />}
                        iconPosition="right"
                      >
                        Already Registered? Sign In
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 px-3.5 py-2 rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Register or sign in first to unlock voice reporting and live tracking</span>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '140ms' }}>
              <div className="relative rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-700 shadow-2xl bg-slate-100 dark:bg-slate-900 transition-transform duration-500 hover:scale-[1.01]">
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

      {/* Step-by-Step Portal Flow */}
      <section className="py-14 bg-white dark:bg-[#0b1526] border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 animate-fade-up">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              How Suno Saathi Works — Step by Step
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              A clear, guided flow from registration &amp; sign-in to voice reporting and resolution
              tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card
              variant="hover"
              padding="md"
              className="space-y-2 transition-all duration-300 hover:-translate-y-1 animate-fade-up"
              style={{ animationDelay: '80ms' }}
            >
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>1. Register or Sign In</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Create your citizen account in seconds or sign in with Google to protect your
                grievance history and unlock the voice assistant.
              </p>
            </Card>

            <Card
              variant="hover"
              padding="md"
              className="space-y-2 transition-all duration-300 hover:-translate-y-1 animate-fade-up"
              style={{ animationDelay: '160ms' }}
            >
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <Mic className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>2. Speak on Your Home Screen</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Describe road, streetlight, water, or sanitation issues naturally in Hindi, English,
                Hinglish, Bhojpuri, or Maithili with auto language detection and hands-free auto-mic.
              </p>
            </Card>

            <Card
              variant="hover"
              padding="md"
              className="space-y-2 transition-all duration-300 hover:-translate-y-1 animate-fade-up"
              style={{ animationDelay: '240ms' }}
            >
              <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>3. Track Until Solved</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Receive your tracking ID (<code className="font-mono">SS-2026-XXXXXX</code>) and
                follow progress as the concerned department resolves the problem.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Civic Service Departments Overview */}
      <section className="py-16 bg-[#f4f6f9] dark:bg-[#070d18] border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg animate-fade-up">
              <img
                src="/images/modern-smart-city.jpg"
                alt="Clean modern urban neighbourhood infrastructure"
                className="w-full h-64 sm:h-80 object-cover"
              />
            </div>

            <div className="lg:col-span-7 space-y-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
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

      {/* Visual Gallery & Production Capabilities */}
      <section className="py-16 bg-white dark:bg-[#0b1526]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Built for Real-World Civic Redressal
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl">
                Designed for citizens, field departments, and portal administrators with automatic
                language understanding, customizable themes, and encrypted cloud persistence.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                <Globe className="h-3.5 w-3.5 text-primary-600 dark:text-primary-400" />
                Auto Language Understanding
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                <Palette className="h-3.5 w-3.5 text-primary-600 dark:text-primary-400" />
                4 Style Themes + Dark Mode
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card variant="hover" padding="none" className="overflow-hidden flex flex-col">
              <img
                src="/images/hero-voice-report.jpg"
                alt="Citizen speaking naturally into mobile voice grievance portal"
                className="w-full h-48 object-cover"
              />
              <div className="p-5 space-y-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Hands-Free Voice &amp; Auto-Mic
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Speak naturally in your preferred language. The assistant automatically detects
                  Hindi, English, Hinglish, Bhojpuri, or Maithili and listens hands-free.
                </p>
              </div>
            </Card>

            <Card variant="hover" padding="none" className="overflow-hidden flex flex-col">
              <img
                src="/images/gov-review-desk.jpg"
                alt="Municipal department desk reviewing and updating civic complaints"
                className="w-full h-48 object-cover"
              />
              <div className="p-5 space-y-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Dedicated Department Desks
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Complaints route straight to Roads, Electrical, Water Supply, or Sanitation teams
                  with live status updates and official department notes.
                </p>
              </div>
            </Card>

            <Card variant="hover" padding="none" className="overflow-hidden flex flex-col">
              <img
                src="/images/civic-neighbourhood-clean.jpg"
                alt="Clean, well-lit civic neighbourhood after timely resolution"
                className="w-full h-48 object-cover"
              />
              <div className="p-5 space-y-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Verified Resolution &amp; Privacy
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Personal citizen details stay protected in Cloudflare D1 while public tracking
                  gives transparent progress without exposing sensitive information.
                </p>
              </div>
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
