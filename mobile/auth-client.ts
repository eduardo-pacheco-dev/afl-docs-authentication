/**
 * Cliente TypeScript da API de autenticação da AFL Engenharia.
 *
 * Funciona em React Native, Expo, Flutter (via chamadas HTTP equivalentes),
 * Android/iOS nativos ou qualquer runtime com `fetch`.
 *
 * Endpoint: URL /exec da Web App publicada.
 *
 * Exemplo:
 *   const auth = new AflAuthClient({ endpoint: 'https://script.google.com/macros/s/.../exec' });
 *   const session = await auth.signIn({ email, password });
 *   await SecureStore.setItemAsync('afl.token', session.token);
 *   // em uma nova abertura:
 *   auth.setToken(await SecureStore.getItemAsync('afl.token'));
 *   const user = await auth.me();
 *
 * Não dependa de `bootstrap.googleClientId` para login Google nativo: esse
 * campo é o Client ID Web. Android/iOS usam os próprios client IDs OAuth.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: 'password' | 'google' | string;
  /** Papel de acesso: administrador ou membro. */
  role: 'admin' | 'member';
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  /** Indica se a conta já possui uma senha definida. */
  hasPassword: boolean;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface BootstrapInfo {
  appName: string;
  /** Client ID Web (Google Identity Services). Não use no SDK nativo. */
  googleClientId: string;
  devMode: boolean;
  googleSessionAvailable: boolean;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface ResetRequestResult {
  delivered: boolean;
  /** Presente apenas quando DEV_MODE=true no servidor. */
  devToken?: string;
  resetLink?: string;
  emailSent?: boolean;
}

export interface UpdateProfileInput {
  name: string;
  email: string;
}

export interface ChangePasswordInput {
  /** Obrigatório quando a conta já possui senha. */
  currentPassword?: string;
  newPassword: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
}

interface ApiEnvelope<T> {
  apiVersion?: number;
  requestId?: string;
  ok: boolean;
  data?: T;
  error?: ApiErrorPayload;
}

export class AflAuthError extends Error {
  readonly code: string;
  readonly requestId?: string;

  constructor(code: string, message: string, requestId?: string) {
    super(message);
    this.name = 'AflAuthError';
    this.code = code;
    this.requestId = requestId;
  }
}

export interface AflAuthClientOptions {
  /** URL /exec da Web App. */
  endpoint: string;
  /** Injeção opcional de fetch (testes, polyfills). */
  fetchImpl?: typeof fetch;
}

const GENERIC_ERROR = 'Não foi possível concluir a operação. Tente novamente.';

export class AflAuthClient {
  private readonly endpoint: string;
  private readonly fetchImpl: typeof fetch;
  private token: string | null = null;

  constructor(options: AflAuthClientOptions) {
    if (!options?.endpoint) {
      throw new Error('Informe a URL /exec da Web App em `endpoint`.');
    }
    this.endpoint = options.endpoint;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  setToken(token: string | null): void {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  async bootstrap(): Promise<BootstrapInfo> {
    return this.call<BootstrapInfo>('bootstrap');
  }

  async signUp(input: SignUpInput): Promise<AuthSession> {
    const session = await this.call<AuthSession>('signUp', { ...input });
    this.token = session.token;
    return session;
  }

  async signIn(input: SignInInput): Promise<AuthSession> {
    const session = await this.call<AuthSession>('signIn', { ...input });
    this.token = session.token;
    return session;
  }

  /** @param credential ID token emitido pelo SDK nativo do Google. */
  async signInWithGoogle(credential: string): Promise<AuthSession> {
    const session = await this.call<AuthSession>('signInWithGoogle', {
      credential,
    });
    this.token = session.token;
    return session;
  }

  async requestPasswordReset(email: string): Promise<ResetRequestResult> {
    return this.call<ResetRequestResult>('requestPasswordReset', { email });
  }

  async updateProfile(input: UpdateProfileInput): Promise<AuthUser> {
    if (!this.token) {
      throw new AflAuthError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    const data = await this.call<{ user: AuthUser }>('updateProfile', {
      ...input,
    });
    return data.user;
  }

  async changePassword(input: ChangePasswordInput): Promise<AuthUser> {
    if (!this.token) {
      throw new AflAuthError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    const data = await this.call<{ changed: boolean; user: AuthUser }>(
      'changePassword',
      { ...input }
    );
    return data.user;
  }

  async resetPassword(token: string, password: string): Promise<{ email: string }> {
    return this.call<{ email: string }>('resetPassword', { token, password });
  }

  async me(): Promise<AuthUser> {
    if (!this.token) {
      throw new AflAuthError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    const data = await this.call<{ user: AuthUser }>('me');
    return data.user;
  }

  async signOut(): Promise<void> {
    if (!this.token) return;
    try {
      await this.call<{ signedOut: boolean }>('signOut');
    } finally {
      this.token = null;
    }
  }

  /**
   * Verificação de disponibilidade da API (GET ?api=health).
   * Útil em telas de diagnóstico do app.
   */
  async health(): Promise<{ status: string; app: string; serverTime: string }> {
    const response = await this.fetchImpl(`${this.endpoint}?api=health`, {
      method: 'GET',
    });
    const envelope = await this.readEnvelope<{
      status: string;
      app: string;
      serverTime: string;
    }>(response);
    return envelope;
  }

  private async call<T>(
    action: string,
    payload: Record<string, unknown> = {}
  ): Promise<T> {
    const body: Record<string, unknown> = {
      action,
      payload: this.token ? { ...payload, token: this.token } : payload,
    };

    let response: Response;
    try {
      response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new AflAuthError(
        'network_error',
        'Não foi possível conectar. Verifique sua internet e tente novamente.'
      );
    }

    return this.readEnvelope<T>(response);
  }

  private async readEnvelope<T>(response: Response): Promise<T> {
    const text = await response.text();
    let envelope: ApiEnvelope<T> | null = null;

    try {
      envelope = JSON.parse(text) as ApiEnvelope<T>;
    } catch {
      envelope = null;
    }

    if (!envelope || typeof envelope.ok !== 'boolean') {
      throw new AflAuthError(
        'invalid_response',
        `Resposta inesperada (HTTP ${response.status}). Confirme que a URL é de uma implantação versionada publicada com acesso "Qualquer pessoa".`
      );
    }

    if (!envelope.ok) {
      throw new AflAuthError(
        envelope.error?.code || 'server_error',
        envelope.error?.message || GENERIC_ERROR,
        envelope.requestId
      );
    }

    return envelope.data as T;
  }
}
