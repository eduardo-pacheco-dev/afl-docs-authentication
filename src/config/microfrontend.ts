/**
 * URL do microfrontend principal, carregado em /inicio.
 * Pode ser sobrescrita no build com VITE_MAIN_MICROFRONTEND_URL.
 */
const DEFAULT_MAIN_MICROFRONTEND_URL =
  'https://script.google.com/macros/s/AKfycbxYxKBazlq2gAa69m9bZREDHBjHTBWHMIGD3IaL-eVr12y5aelfk1SVgYdbosDAZ_Q/exec';

const envUrl = import.meta.env.VITE_MAIN_MICROFRONTEND_URL as
  | string
  | undefined;

export const MAIN_MICROFRONTEND_URL =
  typeof envUrl === 'string' && envUrl.trim()
    ? envUrl.trim()
    : DEFAULT_MAIN_MICROFRONTEND_URL;

const BASE_URL = new URL(MAIN_MICROFRONTEND_URL);
const ALLOWED_APP_PATH_PREFIXES = ['/macros/s/', '/a/macros/'];
const DOMAIN_APP_PATH = /^\/a\/macros\/[^/]+\/s\/([^/]+)(\/.*)?$/;

/**
 * Converte URLs de implantação de domínio
 * (/a/macros/<dominio>/s/<deployment>/exec) para a URL genérica do mesmo
 * deployment (/macros/s/<deployment>/exec). O acesso continua sendo definido
 * pela implantação (DOMAIN), mas a URL genérica tende a preservar melhor a
 * sessão Google quando carregada no iframe do shell.
 */
export function toEmbeddableAppsScriptUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value, BASE_URL);
  } catch {
    return value;
  }

  const match = url.pathname.match(DOMAIN_APP_PATH);
  if (match) {
    url.pathname = `/macros/s/${match[1]}${match[2] || ''}`;
  }

  return url.href;
}

/**
 * Valida URLs que podem ser abertas em abas do shell.
 * Restringe ao script.google.com e a implantações Apps Script.
 */
export function resolveMicrofrontendUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 4096) return null;

  let url: URL;
  try {
    url = new URL(value, BASE_URL);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:') return null;
  if (url.origin !== BASE_URL.origin) return null;
  if (url.username || url.password) return null;

  const isMain = url.pathname === BASE_URL.pathname;
  const inAppPath = ALLOWED_APP_PATH_PREFIXES.some((prefix) =>
    url.pathname.startsWith(prefix)
  );

  return isMain || inAppPath ? url.href : null;
}

/**
 * O conteúdo do microfrontend roda em um iframe do Apps Script
 * (googleusercontent.com) ou no próprio script.google.com.
 */
export function isMicrofrontendMessageOrigin(origin: string): boolean {
  return (
    origin === BASE_URL.origin || origin.endsWith('.googleusercontent.com')
  );
}

/**
 * O shell informa ao microfrontend que ele está embutido. O app remoto usa
 * esse parâmetro para interceptar cliques e abrir abas internas.
 */
export function withShellEmbedFlag(value: string): string {
  const url = new URL(value);
  url.searchParams.set('afl_shell', '1');
  return url.href;
}
