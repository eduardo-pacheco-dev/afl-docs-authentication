import { useEffect, useReducer, type KeyboardEvent } from 'react';
import { Close, Launch } from '@carbon/icons-react';
import { AppHeader } from '../components/AppHeader';
import {
  isMicrofrontendMessageOrigin,
  MAIN_MICROFRONTEND_URL,
  resolveMicrofrontendUrl,
  withShellEmbedFlag,
} from '../config/microfrontend';

interface MicrofrontendTab {
  id: string;
  url: string;
  title: string;
}

interface TabsState {
  tabs: MicrofrontendTab[];
  activeId: string;
}

type TabsAction =
  | { type: 'open'; tab: MicrofrontendTab }
  | { type: 'activate'; id: string }
  | { type: 'close'; id: string };

const MAIN_TAB: MicrofrontendTab = {
  id: 'main',
  url: MAIN_MICROFRONTEND_URL,
  title: 'Plataforma',
};

function tabsReducer(state: TabsState, action: TabsAction): TabsState {
  switch (action.type) {
    case 'open': {
      const existing = state.tabs.find((tab) => tab.url === action.tab.url);
      if (existing) {
        return { ...state, activeId: existing.id };
      }
      return {
        tabs: [...state.tabs, action.tab],
        activeId: action.tab.id,
      };
    }
    case 'activate': {
      if (!state.tabs.some((tab) => tab.id === action.id)) return state;
      return { ...state, activeId: action.id };
    }
    case 'close': {
      if (action.id === MAIN_TAB.id) return state;
      const index = state.tabs.findIndex((tab) => tab.id === action.id);
      if (index === -1) return state;

      const tabs = state.tabs.filter((tab) => tab.id !== action.id);
      const activeId =
        state.activeId === action.id
          ? tabs[Math.max(0, index - 1)].id
          : state.activeId;

      return { tabs, activeId };
    }
    default:
      return state;
  }
}

function createTabId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Shell autenticado com microfrontends em abas.
 *
 * O conteúdo remoto pode solicitar uma nova aba enviando:
 *   { type: 'afl:shell:navigate', url: 'https://script.google.com/...', title: '...' }
 * para os ancestrais via window.parent.postMessage.
 */
export function MainPage() {
  const [state, dispatch] = useReducer(tabsReducer, {
    tabs: [MAIN_TAB],
    activeId: MAIN_TAB.id,
  });

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isMicrofrontendMessageOrigin(event.origin)) return;

      const data = event.data as
        | { type?: unknown; url?: unknown; title?: unknown }
        | null;
      if (!data || data.type !== 'afl:shell:navigate') return;

      const url = resolveMicrofrontendUrl(data.url);
      if (!url) return;

      const title =
        typeof data.title === 'string' && data.title.trim()
          ? data.title.trim().slice(0, 64)
          : 'Nova aba';

      dispatch({
        type: 'open',
        tab: { id: createTabId(), url, title },
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const activeTab =
    state.tabs.find((tab) => tab.id === state.activeId) ?? state.tabs[0];

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % state.tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + state.tabs.length) % state.tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = state.tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const next = state.tabs[nextIndex];
      dispatch({ type: 'activate', id: next.id });
      document.getElementById(`mf-tab-${next.id}`)?.focus();
    }
  };

  return (
    <div className="microfrontend-shell">
      <AppHeader />

      <div className="microfrontend-tabs">
        <div
          className="microfrontend-tabs__list"
          role="tablist"
          aria-label="Abas da plataforma"
        >
          {state.tabs.map((tab, index) => {
            const isActive = tab.id === state.activeId;
            const canClose = tab.id !== MAIN_TAB.id;

            return (
              <div
                key={tab.id}
                className={[
                  'microfrontend-tab',
                  isActive ? 'microfrontend-tab--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <button
                  id={`mf-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`mf-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  className="microfrontend-tab__button"
                  title={tab.title}
                  onClick={() => dispatch({ type: 'activate', id: tab.id })}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  {tab.title}
                </button>
                {canClose ? (
                  <button
                    type="button"
                    className="microfrontend-tab__close"
                    aria-label={`Fechar aba ${tab.title}`}
                    onClick={() => dispatch({ type: 'close', id: tab.id })}
                  >
                    <Close size={12} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <a
          className="microfrontend-tabs__external"
          href={activeTab.url}
          target="_blank"
          rel="noreferrer"
        >
          <Launch size={12} aria-hidden="true" />
          <span>Abrir em nova aba</span>
        </a>
      </div>

      <main className="microfrontend-body">
        {state.tabs.map((tab) => (
          <div
            key={tab.id}
            id={`mf-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`mf-tab-${tab.id}`}
            hidden={tab.id !== state.activeId}
            className="microfrontend-panel"
          >
            <iframe
              className="microfrontend-frame"
              src={withShellEmbedFlag(tab.url)}
              title={`AFL Engenharia — ${tab.title}`}
              allow="clipboard-read; clipboard-write; fullscreen"
              allowFullScreen
              loading="eager"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        ))}
      </main>
    </div>
  );
}
