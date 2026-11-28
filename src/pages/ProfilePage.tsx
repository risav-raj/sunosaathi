import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ThemeToggleSwitch } from '../components/ui/ThemeToggleSwitch';
import { User, Mail, Shield } from 'lucide-react';

export function ProfilePage() {
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();

  if (!user) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto text-center">
        <p className="text-gray-600 dark:text-slate-300">{t('loginRequired')}</p>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{t('profile')}</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <User className="h-5 w-5 text-primary-600" />
            <span>{userProfile?.name || 'Citizen'}</span>
            <Badge variant={userProfile?.role === 'admin' ? 'info' : 'success'}>
              {userProfile?.isSuperAdmin ? 'Super Admin' : userProfile?.role || 'citizen'}
            </Badge>
            {userProfile?.department && (
              <Badge variant="default">Dept: {userProfile.department}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="flex items-center gap-3 text-gray-700 dark:text-slate-300">
            <Mail className="h-4 w-4 text-gray-400" />
            <span>{user.email}</span>
          </div>
          <div className="flex items-center gap-3 text-gray-700 dark:text-slate-300">
            <Shield className="h-4 w-4 text-gray-400" />
            <span>
              UID:{' '}
              <code className="font-mono text-xs bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                {user.uid}
              </code>
            </span>
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-medium text-gray-800 dark:text-slate-200">Appearance &amp; Style Theme</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Choose your color style and Light or Dark theme
              </p>
            </div>
            <ThemeToggleSwitch showLabel showStylePicker />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
