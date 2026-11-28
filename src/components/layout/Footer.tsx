import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <footer className="bg-white dark:bg-[#0b1526] border-t border-slate-200 dark:border-slate-800 mt-auto transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 items-start">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-3" aria-label="Suno Saathi Home">
              <img
                src="/icons/app-emblem.jpg"
                alt="Suno Saathi Crest"
                className="h-9 w-9 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
              <span className="font-bold text-lg text-slate-900 dark:text-slate-100">
                Suno Saathi
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400">
              {t('tagline')} — Public Civic Grievance Redressal &amp; Citizen Status Tracking
              Portal across India.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Citizen Services
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                >
                  Portal Intro
                </Link>
              </li>
              {user ? (
                <>
                  <li>
                    <Link
                      to="/voice"
                      className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Home (Voice)
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/report"
                      className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Written Form
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/track"
                      className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Track Status
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Citizen Sign In
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="text-slate-600 dark:text-slate-400 hover:text-primary-700 dark:hover:text-primary-300"
                    >
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 Suno Saathi Public Civic Portal. All rights reserved.</p>
          <span className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            Privacy-protected grievance tracking
          </span>
        </div>
      </div>
    </footer>
  );
}
