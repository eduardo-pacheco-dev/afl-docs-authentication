import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@carbon/react';

interface GoogleSignInButtonProps {
  clientId: string;
  sessionAvailable: boolean;
  ready?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onCredential: (credential?: string) => void;
}

type GisStatus = 'idle' | 'loading' | 'ready' | 'failed';

let gisLoader: Promise<void> | null = null;

function loadGoogleIdentityServices(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisLoader) return gisLoader;

  gisLoader = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      'google-identity-services'
    ) as HTMLScriptElement | null;

    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Falha ao carregar o Google Identity Services.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-identity-services';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => reject(new Error('Falha ao carregar o Google Identity Services.')),
      { once: true }
    );
    document.head.appendChild(script);
  });

  return gisLoader;
}

export function GoogleSignInButton({
  clientId,
  sessionAvailable,
  ready = true,
  disabled = false,
  busy = false,
  onCredential,
}: GoogleSignInButtonProps) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [gisStatus, setGisStatus] = useState<GisStatus>(clientId ? 'loading' : 'idle');

  const handleCredential = useCallback(
    (credential?: string) => {
      onCredential(credential);
    },
    [onCredential]
  );

  useEffect(() => {
    if (!clientId) {
      setGisStatus('idle');
      return;
    }

    let cancelled = false;
    setGisStatus('loading');

    loadGoogleIdentityServices()
      .then(() => {
        if (cancelled) return;
        const accounts = window.google?.accounts?.id;
        const slot = slotRef.current;
        if (!accounts || !slot) {
          setGisStatus('failed');
          return;
        }

        accounts.initialize({
          client_id: clientId,
          callback: (response: { credential?: string }) =>
            handleCredential(response.credential),
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          locale: 'pt_BR',
        });

        slot.innerHTML = '';
        accounts.renderButton(slot, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: 336,
          locale: 'pt-BR',
        });
        setGisStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setGisStatus('failed');
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, handleCredential]);

  if (!ready) {
    return <div className="auth-google" aria-hidden="true" />;
  }

  if (clientId) {
    const unavailable = disabled || busy;
    return (
      <>
        <div
          className={[
            'auth-google',
            unavailable ? 'auth-google--disabled' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-busy={busy}
        >
          <div className="auth-google__slot" ref={slotRef} />
          {gisStatus === 'loading' ? (
            <span className="auth-google__placeholder">Carregando Google…</span>
          ) : null}
        </div>

        {gisStatus === 'failed' ? (
          <>
            <div className="auth-google">
              <GoogleButton
                busy={busy}
                disabled={disabled}
                onClick={() => handleCredential(undefined)}
              />
            </div>
            <p className="auth-hint">
              Não foi possível carregar o botão oficial do Google. Se a Web App
              estiver publicada para executar como você, o login pela sessão do
              Google ainda funciona.
            </p>
          </>
        ) : null}
      </>
    );
  }

  return (
    <>
      <div className="auth-google">
        <GoogleButton
          busy={busy}
          disabled={disabled || !sessionAvailable}
          onClick={() => handleCredential(undefined)}
        />
      </div>
      {!sessionAvailable ? (
        <p className="auth-hint">
          O login com Google não está configurado neste ambiente. Defina
          <code> GOOGLE_CLIENT_ID </code>
          nas propriedades do script ou entre com e-mail e senha.
        </p>
      ) : null}
    </>
  );
}

function GoogleButton({
  onClick,
  disabled,
  busy,
}: {
  onClick: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  return (
    <Button
      type="button"
      kind="tertiary"
      size="lg"
      className="auth-google-button"
      onClick={onClick}
      disabled={disabled || busy}
    >
      <span className="auth-google-button__content">
        <GoogleGlyph />
        <span>{busy ? 'Conectando ao Google…' : 'Continuar com Google'}</span>
      </span>
    </Button>
  );
}

function GoogleGlyph() {
  return (
    <svg
      className="auth-google-button__glyph"
      viewBox="0 0 48 48"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
