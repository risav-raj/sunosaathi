import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Mic,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { GoogleSignInButton } from '../components/ui/GoogleSignInButton';
import { toast } from '../components/ui/Toast';
import type { Language } from '../types';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  language: Language;
  terms: boolean;
}

export function RegisterPage() {
  const { register: registerUser, loading: authLoading } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      language: currentLanguage,
      terms: false,
    },
  });

  const password = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    setError('');
    try {
      await registerUser(data.email, data.password, data.name, data.language);
      toast(t('registrationSuccess'), { variant: 'success' });
      navigate('/voice', { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('registrationFailed');
      setError(message);
      toast(message, { variant: 'error' });
    }
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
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
              Create Your Citizen Account
            </h1>
            <p className="text-sm text-primary-100 leading-relaxed">
              Register once to submit civic grievances by voice or form and track every resolution
              update from your personal dashboard.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/20 flex items-start gap-2 text-xs text-primary-100">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
          <span>Your private complaint descriptions and photos remain protected.</span>
        </div>
      </div>

      <div className="lg:col-span-7">
        <Card padding="lg" className="rounded-xl shadow-md border border-slate-200 dark:border-slate-800">
          <div className="mb-5">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('register')}</h2>
            <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">{t('registerSubtitle')}</p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 flex items-start gap-2 text-red-700 dark:text-red-300 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t('fullName')}
              type="text"
              placeholder={t('fullNamePlaceholder')}
              autoComplete="name"
              error={errors.name?.message}
              {...register('name', {
                required: t('nameRequired'),
                minLength: { value: 2, message: t('nameMinLength') },
              })}
            />

            <Input
              label={t('email')}
              type="email"
              placeholder="you@example.com"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Input
                  label={t('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('passwordPlaceholder')}
                  autoComplete="new-password"
                  error={errors.password?.message}
                  {...register('password', {
                    required: t('passwordRequired'),
                    minLength: { value: 6, message: t('passwordMinLength') },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label={t('confirmPassword')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder={t('confirmPasswordPlaceholder')}
                  autoComplete="new-password"
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword', {
                    required: t('confirmPasswordRequired'),
                    validate: (value) => value === password || t('passwordsDontMatch'),
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="terms"
                className="mt-1 h-4 w-4 rounded border-gray-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
                {...register('terms', { required: t('termsRequired') })}
              />
              <label htmlFor="terms" className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
                I agree to submit accurate local civic issue details and accept Suno Saathi&apos;s
                privacy policy for complaint tracking.
              </label>
            </div>

            {errors.terms && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {errors.terms.message}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={isSubmitting || authLoading}
              icon={<ArrowRight className="h-4 w-4" />}
              iconPosition="right"
            >
              Create Account &amp; Continue
            </Button>
          </form>

          <GoogleSignInButton text="signup_with" onSuccess={() => navigate('/voice', { replace: true })} />

          <p className="mt-5 text-center text-sm text-gray-600 dark:text-slate-300">
            {t('hasAccount')}{' '}
            <Link to="/login" className="text-primary-600 dark:text-primary-400 hover:text-primary-700 font-semibold">
              {t('login')}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
