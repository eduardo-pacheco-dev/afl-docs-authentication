import { ApiError } from './errors';
import { mockApi } from './mock';
import type {
  AuthSession,
  AuthUser,
  BootstrapInfo,
  ChangePasswordInput,
  CreateManagedUserInput,
  ResetRequestResult,
  SignInInput,
  SignUpInput,
  UpdateManagedUserInput,
  UpdateProfileInput,
} from './types';

type Envelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

interface ScriptRunner {
  withSuccessHandler(handler: (value: unknown) => void): ScriptRunner;
  withFailureHandler(handler: (error: unknown) => void): ScriptRunner;
  [fn: string]: unknown;
}

declare global {
  interface Window {
    google?: {
      script?: { run?: ScriptRunner };
      accounts?: {
        id: {
          initialize(config: Record<string, unknown>): void;
          renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
          cancel(): void;
        };
      };
    };
  }
}

const GENERIC_ERROR =
  'Não foi possível concluir a operação agora. Tente novamente em instantes.';

function hasServerBridge(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.google?.script?.run?.withSuccessHandler === 'function'
  );
}

function callServer<T>(fn: string, payload?: object): Promise<T> {
  const run = window.google?.script?.run;
  if (!run || typeof run[fn] !== 'function') {
    return Promise.reject(
      new ApiError(
        'bridge_unavailable',
        'Não foi possível conectar ao servidor do Apps Script. Recarregue a página.'
      )
    );
  }

  return new Promise<T>((resolve, reject) => {
    const runner = run
      .withSuccessHandler((value: unknown) => {
        const envelope = value as Envelope<T> | undefined;
        if (envelope && envelope.ok === true) {
          resolve(envelope.data);
          return;
        }
        if (envelope && envelope.ok === false) {
          reject(
            new ApiError(
              envelope.error?.code || 'server_error',
              envelope.error?.message || GENERIC_ERROR
            )
          );
          return;
        }
        reject(new ApiError('invalid_response', GENERIC_ERROR));
      })
      .withFailureHandler((error: unknown) => {
        const message =
          error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : GENERIC_ERROR;
        reject(new ApiError('network_error', message));
      });

    try {
      (runner[fn] as (value?: unknown) => void)(payload);
    } catch (error) {
      reject(
        new ApiError(
          'network_error',
          error instanceof Error ? error.message : GENERIC_ERROR
        )
      );
    }
  });
}

function mock<T>(operation: () => Promise<T>): Promise<T> {
  return operation();
}

export const api = {
  bootstrap(): Promise<BootstrapInfo> {
    return hasServerBridge()
      ? callServer<BootstrapInfo>('apiBootstrap')
      : mock(() => mockApi.bootstrap());
  },

  signUp(input: SignUpInput): Promise<AuthSession> {
    return hasServerBridge()
      ? callServer<AuthSession>('apiSignUp', input)
      : mock(() => mockApi.signUp(input));
  },

  signIn(input: SignInInput): Promise<AuthSession> {
    return hasServerBridge()
      ? callServer<AuthSession>('apiSignIn', input)
      : mock(() => mockApi.signIn(input));
  },

  signInWithGoogle(credential?: string): Promise<AuthSession> {
    const payload = credential ? { credential } : {};
    return hasServerBridge()
      ? callServer<AuthSession>('apiSignInWithGoogle', payload)
      : mock(() => mockApi.signInWithGoogle(credential));
  },

  requestPasswordReset(email: string): Promise<ResetRequestResult> {
    return hasServerBridge()
      ? callServer<ResetRequestResult>('apiRequestPasswordReset', { email })
      : mock(() => mockApi.requestPasswordReset(email));
  },

  updateProfile(
    token: string,
    input: UpdateProfileInput
  ): Promise<{ user: AuthUser }> {
    const payload = { token, ...input };
    return hasServerBridge()
      ? callServer<{ user: AuthUser }>('apiUpdateProfile', payload)
      : mock(() => mockApi.updateProfile(token, input));
  },

  changePassword(
    token: string,
    input: ChangePasswordInput
  ): Promise<{ changed: boolean; user: AuthUser }> {
    const payload = { token, ...input };
    return hasServerBridge()
      ? callServer<{ changed: boolean; user: AuthUser }>(
          'apiChangePassword',
          payload
        )
      : mock(() => mockApi.changePassword(token, input));
  },

  listUsers(token: string): Promise<{ users: AuthUser[] }> {
    return hasServerBridge()
      ? callServer<{ users: AuthUser[] }>('apiListUsers', { token })
      : mock(() => mockApi.listUsers(token));
  },

  createManagedUser(
    token: string,
    input: CreateManagedUserInput
  ): Promise<{ user: AuthUser }> {
    const payload = { token, ...input };
    return hasServerBridge()
      ? callServer<{ user: AuthUser }>('apiCreateManagedUser', payload)
      : mock(() => mockApi.createManagedUser(token, input));
  },

  updateManagedUser(
    token: string,
    userId: string,
    input: UpdateManagedUserInput
  ): Promise<{ user: AuthUser }> {
    const payload = { token, userId, ...input };
    return hasServerBridge()
      ? callServer<{ user: AuthUser }>('apiUpdateManagedUser', payload)
      : mock(() => mockApi.updateManagedUser(token, userId, input));
  },

  deleteManagedUser(
    token: string,
    userId: string
  ): Promise<{ deleted: boolean }> {
    return hasServerBridge()
      ? callServer<{ deleted: boolean }>('apiDeleteManagedUser', {
          token,
          userId,
        })
      : mock(() => mockApi.deleteManagedUser(token, userId));
  },

  resetPassword(token: string, password: string): Promise<{ email: string }> {
    return hasServerBridge()
      ? callServer<{ email: string }>('apiResetPassword', { token, password })
      : mock(() => mockApi.resetPassword(token, password));
  },

  me(token: string): Promise<{ user: AuthUser }> {
    return hasServerBridge()
      ? callServer<{ user: AuthUser }>('apiMe', { token })
      : mock(() => mockApi.me(token));
  },

  signOut(token: string): Promise<void> {
    return hasServerBridge()
      ? callServer<{ signedOut: boolean }>('apiSignOut', { token }).then(() => undefined)
      : mock(() => mockApi.signOut(token));
  },
};
