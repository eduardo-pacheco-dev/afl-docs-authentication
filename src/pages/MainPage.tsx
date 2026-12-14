import { Launch } from '@carbon/icons-react';
import { AppHeader } from '../components/AppHeader';
import { MAIN_MICROFRONTEND_URL } from '../config/microfrontend';

/**
 * Shell autenticado: o conteúdo principal é um microfrontend remoto.
 * O iframe é cross-origin, sem compartilhamento de token com o host.
 */
export function MainPage() {
  return (
    <div className="microfrontend-shell">
      <AppHeader />

      <div className="microfrontend-bar">
        <span className="microfrontend-bar__title">
          Plataforma AFL Engenharia
        </span>
        <a
          className="microfrontend-bar__link"
          href={MAIN_MICROFRONTEND_URL}
          target="_blank"
          rel="noreferrer"
        >
          <Launch size={12} aria-hidden="true" />
          Abrir em nova aba
        </a>
      </div>

      <main className="microfrontend-body">
        <iframe
          className="microfrontend-frame"
          src={MAIN_MICROFRONTEND_URL}
          title="AFL Engenharia — Plataforma"
          allow="clipboard-read; clipboard-write; fullscreen"
          allowFullScreen
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </main>
    </div>
  );
}
