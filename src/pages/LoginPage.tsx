import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Mic,
  ArrowRight,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchAuthConfig } from '../services/voiceApiService';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { GoogleSignInButton } from '../components/ui/GoogleSignInButton';
import { toast } from '../components/ui/Toast';

interface LoginForm {
  email: string;
  password: string;
}

export function LoginPage() {
  const { user, userProfile, login, loginAsDemo, logout, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [demoCitizenEnabled, setDemoCitizenEnabled] = useState(false);

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const getPostLoginTarget = (role?: string) => {
    if (role === 'admin') return '/admin';
    if (role === 'official') return '/official';
    if (fromPath && fromPath !== '/login' && fromPath !== '/register') return fromPath;
    return '/voice';
  };

  useEffect(() => {
    let active = true;
    void fetchAuthConfig()
      .then((cfg) => {
        if (active) setDemoCitizenEnabled(Boolean(cfg.demoCitizenEnabled));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setError('');
    try {
      const profile = await login(data.email, data.password);
      toast(t('loginSuccess'), { variant: 'success' });
      navigate(getPostLoginTarget(profile?.role), { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('loginFailed');
      setError(message);
      toast(message, { variant: 'error' });
    }
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Portal Overview Panel */}
      <div className="lg:col-span-5 bg-primary-800 text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-md">
        <div className="space-y-6">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 border border-white/25">
              <Mic className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-xl block leading-tight">Suno Saathi</span>
              <span className="text-xs text-primary-200">Awaaz Se Sarkari Seva</span>
            </div>
          </Link>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug mb-2">
              Citizen Portal Sign In
            </h1>
            <p className="text-sm text-primary-100 leading-relaxed">
              Sign in with Google or your email to lodge civic complaints, review submitted
              grievances, and follow resolution updates from your dashboard.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/20 flex items-start gap-2 text-xs text-primary-100">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
          <span>Protected citizen account access and private grievance history.</span>
        </div>
      </div>

      {/* Right Sign-In Form Card */}
      <div className="lg:col-span-7 flex flex-col justify-center">
        <Card padding="lg" className="rounded-xl shadow-md border border-slate-200 dark:border-slate-800">
          {user ? (
            <div className="py-6 text-center space-y-4">
              <div className="h-14 w-14 rounded-xl bg-primary-100 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 flex items-center justify-center mx-auto">
                <UserCheck className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Already Signed In
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Signed in as{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {userProfile?.name || user.email}
                  </span>
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => navigate(getPostLoginTarget(userProfile?.role), { replace: true })}
                  icon={<ArrowRight className="h-4 w-4" />}
                  iconPosition="right"
                >
                  {userProfile?.role === 'admin'
                    ? 'Open Admin Console'
                    : userProfile?.role === 'official'
                      ? 'Open Department Desk'
                      : 'Open Voice Home'}
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={() => void logout()}>
                  Switch Account
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('login')}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {t('loginSubtitle')}
                </p>
              </div>

              {error && (
                <div className="mb-5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 flex items-start gap-2 text-red-700 dark:text-red-300 text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label={t('email')}
                  type="email"
                  placeholder="citizen@example.com"
                  autoComplete="email"
                  error={errors.email?.message}
                  {...register('email', {
                    required: t('emailRequired'),
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: t('emailInvalid'),
                    },
                  })}
                />

                <div className="relative">
                  <Input
                    label={t('password')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('passwordPlaceholder')}
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register('password', {
                      required: t('passwordRequired'),
                      minLength: { value: 6, message: t('passwordMinLength') },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={isSubmitting || authLoading}
                  icon={<ArrowRight className="h-4 w-4" />}
                  iconPosition="right"
                >
                  Sign In
                </Button>
              </form>

              <GoogleSignInButton
                text="signin_with"
                onSuccess={() => navigate(getPostLoginTarget('citizen'), { replace: true })}
              />

              {demoCitizenEnabled && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      void loginAsDemo('citizen')
                        .then((profile) => {
                          toast('Demo Citizen session active.', { variant: 'success' });
                          navigate(getPostLoginTarget(profile?.role), { replace: true });
                        })
                        .catch((err) =>
                          toast(err instanceof Error ? err.message : 'Demo login disabled', {
                            variant: 'error',
                          })
                        );
                    }}
                  >
                    Demo Citizen Quick Sign-In
                  </Button>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm">
                <p className="text-slate-600 dark:text-slate-300">
                  {t('noAccount')}{' '}
                  <Link
                    to="/register"
                    className="text-primary-700 dark:text-primary-400 hover:underline font-semibold"
                  >
                    {t('register')}
                  </Link>
                </p>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Register first if you are a new citizen
                </span>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
