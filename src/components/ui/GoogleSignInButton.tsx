import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchAuthConfig } from '../../services/voiceApiService';
import { Button } from './Button';
import { toast } from './Toast';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string; shape?: string }
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({
  onSuccess,
  text = 'continue_with',
}: {
  onSuccess: () => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}) {
  const { loginWithGoogle } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string>('');
  const [redirectAvailable, setRedirectAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAuthConfig()
      .then((cfg) => {
        if (!active) return;
        if (cfg.googleClientId) setClientId(cfg.googleClientId);
        if (cfg.googleRedirectAvailable) setRedirectAvailable(true);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId || redirectAvailable) return;

    const initGoogleButton = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !containerRef.current) return;
      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          if (!res.credential) {
            toast('Google sign-in did not return a credential.', { variant: 'error' });
            return;
          }
          void loginWithGoogle(res.credential)
            .then(() => {
              toast('Signed in with Google successfully.', { variant: 'success' });
              onSuccess();
            })
            .catch((err) => {
              toast(err instanceof Error ? err.message : 'Google sign-in failed.', {
                variant: 'error',
              });
            });
        },
      });
      containerRef.current.innerHTML = '';
      gsi.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text,
        width: 320,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initGoogleButton);
      return () => existingScript.removeEventListener('load', initGoogleButton);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.head.appendChild(script);
  }, [clientId, redirectAvailable, loginWithGoogle, onSuccess, text]);

  if (!clientId && !redirectAvailable) {
    return null;
  }

  return (
    <div className="my-4">
      <div className="relative mb-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200 dark:border-slate-700" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="px-3 bg-white dark:bg-[#0e1729] text-slate-400">or</span>
        </div>
      </div>

      {redirectAvailable ? (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          size="lg"
          onClick={() => {
            window.location.href = '/api/auth/google/start?next=/dashboard';
          }}
        >
          Continue with Google
        </Button>
      ) : (
        <div
          ref={containerRef}
          className="flex justify-center min-h-[44px]"
          aria-label="Sign in with Google"
        />
      )}
    </div>
  );
}
