import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Theme } from '@carbon/react';
import { useAuth } from '../auth/AuthProvider';
import { BrandGlyph } from './BrandGlyph';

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
            <BrandGlyph />
            <span className="auth-wordmark__label">{bootstrap.appName}</span>
          </Link>
        </div>
      </Theme>

      <main className="auth-main">
        <div className="auth-panel">
          <div className="auth-panel__brand">
            <BrandGlyph />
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

        <div className="auth-legal">
          <p className="auth-legal__copyright">
            © {year} {bootstrap.appName} · Acesso restrito a usuários
            autorizados
          </p>
          <nav className="auth-legal__links" aria-label="Documentos legais">
            <Link to="/termos">Termos de uso</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacidade">Privacidade</Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
