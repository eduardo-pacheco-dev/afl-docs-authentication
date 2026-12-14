import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import { ApiError } from '../lib/errors';
import type {
  AuthSession,
  AuthStatus,
  AuthUser,
  BootstrapInfo,
  ChangePasswordInput,
  CreateManagedUserInput,
  SignInInput,
  SignUpInput,
  UpdateManagedUserInput,
  UpdateProfileInput,
} from '../lib/types';

const TOKEN_KEY = 'afl-docs.auth.token';

const DEFAULT_BOOTSTRAP: BootstrapInfo = {
  appName: 'AFL Engenharia',
  googleClientId: '',
  devMode: false,
  googleSessionAvailable: false,
};

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(token: string, remember: boolean) {
  try {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    /* armazenamento bloqueado — a sessão continua válida nesta aba */
  }
}

function dropToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  bootstrap: BootstrapInfo;
  bootstrapReady: boolean;
  signIn(input: SignInInput & { remember?: boolean }): Promise<void>;
  signUp(input: SignUpInput): Promise<void>;
  signInWithGoogle(credential?: string): Promise<void>;
  updateProfile(input: UpdateProfileInput): Promise<void>;
  changePassword(input: ChangePasswordInput): Promise<void>;
  listUsers(): Promise<AuthUser[]>;
  createManagedUser(input: CreateManagedUserInput): Promise<AuthUser>;
  updateManagedUser(
    userId: string,
    input: UpdateManagedUserInput
  ): Promise<AuthUser>;
  deleteManagedUser(userId: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapInfo>(DEFAULT_BOOTSTRAP);
  const [bootstrapReady, setBootstrapReady] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .bootstrap()
      .then((info) => {
        if (!active) return;
        setBootstrap(info);
        setBootstrapReady(true);
      })
      .catch(() => {
        if (active) setBootstrapReady(true);
      });

    const stored = readStoredToken();
    if (!stored) {
      setStatus('anonymous');
      return () => {
        active = false;
      };
    }

    api
      .me(stored)
      .then(({ user: currentUser }) => {
        if (!active) return;
        setToken(stored);
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch(() => {
        if (!active) return;
        dropToken();
        setStatus('anonymous');
      });

    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback((session: AuthSession, remember: boolean) => {
    storeToken(session.token, remember);
    setToken(session.token);
    setUser(session.user);
    setStatus('authenticated');
  }, []);

  const signIn = useCallback(
    async (input: SignInInput & { remember?: boolean }) => {
      const session = await api.signIn({
        email: input.email,
        password: input.password,
      });
      applySession(session, input.remember ?? true);
    },
    [applySession]
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const session = await api.signUp(input);
      applySession(session, true);
    },
    [applySession]
  );

  const signInWithGoogle = useCallback(
    async (credential?: string) => {
      const session = await api.signInWithGoogle(credential);
      applySession(session, true);
    },
    [applySession]
  );

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!token) {
        throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
      }
      const { user: updated } = await api.updateProfile(token, input);
      setUser(updated);
    },
    [token]
  );

  const changePassword = useCallback(
    async (input: ChangePasswordInput) => {
      if (!token) {
        throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
      }
      const { user: updated } = await api.changePassword(token, input);
      setUser(updated);
    },
    [token]
  );

  const requireToken = useCallback(() => {
    if (!token) {
      throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    return token;
  }, [token]);

  const listUsers = useCallback(async () => {
    const { users } = await api.listUsers(requireToken());
    return users;
  }, [requireToken]);

  const createManagedUser = useCallback(
    async (input: CreateManagedUserInput) => {
      const { user: created } = await api.createManagedUser(
        requireToken(),
        input
      );
      return created;
    },
    [requireToken]
  );

  const updateManagedUser = useCallback(
    async (userId: string, input: UpdateManagedUserInput) => {
      const { user: updated } = await api.updateManagedUser(
        requireToken(),
        userId,
        input
      );
      setUser((current) =>
        current && current.id === updated.id ? updated : current
      );
      return updated;
    },
    [requireToken]
  );

  const deleteManagedUser = useCallback(
    async (userId: string) => {
      await api.deleteManagedUser(requireToken(), userId);
    },
    [requireToken]
  );

  const signOut = useCallback(async () => {
    const currentToken = token;
    dropToken();
    setToken(null);
    setUser(null);
    setStatus('anonymous');
    if (currentToken) {
      try {
        await api.signOut(currentToken);
      } catch {
        /* a sessão local já foi encerrada */
      }
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      bootstrap,
      bootstrapReady,
      signIn,
      signUp,
      signInWithGoogle,
      updateProfile,
      changePassword,
      listUsers,
      createManagedUser,
      updateManagedUser,
      deleteManagedUser,
      signOut,
    }),
    [
      status,
      user,
      bootstrap,
      bootstrapReady,
      signIn,
      signUp,
      signInWithGoogle,
      updateProfile,
      changePassword,
      listUsers,
      createManagedUser,
      updateManagedUser,
      deleteManagedUser,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth precisa ser usado dentro de <AuthProvider>.');
  }
  return context;
}
