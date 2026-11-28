import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ThemeToggleSwitch } from '../components/ui/ThemeToggleSwitch';
import { toast } from '../components/ui/Toast';
import { User, Mail, Shield, Trash2, AlertTriangle } from 'lucide-react';

export function ProfilePage() {
  const { user, userProfile, deleteAccount } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!user) {
    return (
      <Card padding="lg" className="max-w-lg mx-auto text-center">
        <p className="text-gray-600 dark:text-slate-300">{t('loginRequired')}</p>
      </Card>
    );
  }

  const handleDeleteOwnAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      toast('Your account has been permanently deleted.', { variant: 'success' });
      setConfirmDeleteOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to delete account.', {
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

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
              <p className="font-medium text-gray-800 dark:text-slate-200">
                Appearance &amp; Style Theme
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Choose your color style and Light or Dark theme
              </p>
            </div>
            <ThemeToggleSwitch showLabel showStylePicker />
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-medium text-red-700 dark:text-red-400">Delete My Account</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {userProfile?.isSuperAdmin
                  ? 'Protected Super Admin accounts cannot be self-deleted.'
                  : 'Permanently delete your user ID, active sessions, and submitted complaints.'}
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={Boolean(userProfile?.isSuperAdmin)}
              onClick={() => setConfirmDeleteOpen(true)}
              icon={<Trash2 className="h-4 w-4" />}
            >
              Delete My ID
            </Button>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Confirm Account Deletion"
        size="sm"
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <p>
              This will permanently delete your account (<strong>{user.email}</strong>) and remove
              your active sessions and associated complaints. This action cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={() => void handleDeleteOwnAccount()}
              icon={<Trash2 className="h-4 w-4" />}
            >
              Yes, Delete My ID
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
