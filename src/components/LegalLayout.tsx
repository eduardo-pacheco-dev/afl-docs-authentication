import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { BrandGlyph } from './BrandGlyph';

interface LegalLayoutProps {
  title: string;
  description?: string;
  updatedAt?: string;
  children: ReactNode;
}

export function LegalLayout({
  title,
  description,
  updatedAt = '13 de dezembro de 2026',
  children,
}: LegalLayoutProps) {
  const { bootstrap } = useAuth();

  return (
    <div className="legal-shell">
      <header className="legal-header">
        <Link
          to="/signin"
          className="legal-brand"
          aria-label={bootstrap.appName}
        >
          <BrandGlyph />
          <span>{bootstrap.appName}</span>
        </Link>
        <Link to="/signin" className="cds--link">
          Voltar
        </Link>
      </header>

      <main className="legal-main">
        <p className="auth-eyebrow">
          <span className="auth-eyebrow__mark" aria-hidden="true" />
          Jurídico
        </p>
        <h1 className="legal-title">{title}</h1>
        {description ? <p className="legal-description">{description}</p> : null}
        <p className="legal-updated">Última atualização: {updatedAt}</p>

        <div className="legal-content">{children}</div>

        <footer className="legal-footer">
          <Link to="/termos">Termos de Uso</Link>
          <span aria-hidden="true">·</span>
          <Link to="/privacidade">Política de Privacidade</Link>
        </footer>
      </main>
    </div>
  );
}
