import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Theme } from '@carbon/react';
import { useAuth } from '../auth/AuthProvider';

interface AuthLayoutProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  eyebrow = 'Acesso seguro',
  title,
  description,
  children,
  footer,
}: AuthLayoutProps) {
  const { bootstrap } = useAuth();
  const year = new Date().getFullYear();

  return (
    <div className="auth-shell">
      <Theme theme="g100" className="auth-brand">
        <div className="auth-brand__grid" aria-hidden="true" />
        <div className="auth-brand__content">
          <Link className="auth-wordmark" to="/signin" aria-label={bootstrap.appName}>
            <Wordmark />
            <span className="auth-wordmark__label">{bootstrap.appName}</span>
          </Link>

          <div className="auth-brand__message">
            <p className="auth-brand__eyebrow">Biblioteca técnica</p>
            <h2 className="auth-brand__title">
              Documentação crítica, acessível com segurança.
            </h2>
            <p className="auth-brand__lede">
              Normas, especificações e procedimentos de engenharia em um só
              lugar — com sessão protegida e dados no Google Workspace.
            </p>
          </div>

          <ul className="auth-brand__meta">
            <li>Carbon Design System</li>
            <li>Login com Google</li>
            <li>Persistência em Google Sheets</li>
          </ul>
        </div>
      </Theme>

      <main className="auth-main">
        <div className="auth-panel">
          <div className="auth-panel__brand">
            <span className="auth-wordmark__glyph" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>{bootstrap.appName}</span>
          </div>

          <p className="auth-eyebrow">
            <span className="auth-eyebrow__mark" aria-hidden="true" />
            {eyebrow}
          </p>
          <h1 className="auth-title">{title}</h1>
          {description ? <p className="auth-lede">{description}</p> : null}

          <div className="auth-form">{children}</div>
          {footer ? <div className="auth-footer">{footer}</div> : null}
        </div>

        <p className="auth-legal">
          © {year} {bootstrap.appName} · Acesso restrito a usuários autorizados
        </p>
      </main>
    </div>
  );
}

function Wordmark() {
  return (
    <span className="auth-wordmark__glyph" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
