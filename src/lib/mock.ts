/**
 * Backend simulado para desenvolvimento local (npm run dev).
 * Ativado automaticamente quando `google.script.run` não existe,
 * ou seja, fora do Google Apps Script. Não é usado em produção.
 */
import { ApiError } from './errors';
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

interface MockUser {
  id: string;
  name: string;
  email: string;
  provider: 'password' | 'google' | string;
  role: 'admin' | 'member';
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  passwordDigest: string;
}

interface MockReset {
  userId: string;
  expiresAt: number;
  used: boolean;
}

interface MockDb {
  users: MockUser[];
  sessions: Record<string, string>;
  resets: Record<string, MockReset>;
}

const DB_KEY = 'afl-docs-auth.mock.v1';
const GOOGLE_DEMO = { name: 'Ana Souza', email: 'ana.souza@afl.com.br' };

const wait = (ms = 450) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function readDb(): MockDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as MockDb;
  } catch {
    /* armazenamento indisponível — segue com banco em memória */
  }
  return { users: [], sessions: {}, resets: {} };
}

function writeDb(db: MockDb) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* ignore */
  }
}

function digest(value: string): string {
  return Array.from(new TextEncoder().encode(value))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function toPublicUser(user: MockUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    provider: user.provider,
    role: user.role || 'member',
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    hasPassword: Boolean(user.passwordDigest),
  };
}

function findSessionUser(db: MockDb, token: string): MockUser | undefined {
  const userId = db.sessions[token];
  if (!userId) return undefined;
  return db.users.find((candidate) => candidate.id === userId);
}

function requireMockAdmin(db: MockDb, token: string): MockUser {
  const user = findSessionUser(db, token);
  if (!user || user.status !== 'active') {
    throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
  }
  if (user.role !== 'admin') {
    throw new ApiError('forbidden', 'Acesso restrito a administradores.');
  }
  return user;
}

function countMockActiveAdmins(db: MockDb): number {
  return db.users.filter(
    (user) => user.role === 'admin' && user.status === 'active'
  ).length;
}

function findUser(db: MockDb, email: string): MockUser | undefined {
  const normalized = email.trim().toLowerCase();
  return db.users.find((user) => user.email === normalized);
}

function createSession(db: MockDb, user: MockUser): AuthSession {
  const token =
    crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
  db.sessions[token] = user.id;
  return {
    token,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    user: toPublicUser(user),
  };
}

function createUser(
  db: MockDb,
  data: {
    name: string;
    email: string;
    password: string;
    provider: 'password' | 'google';
    role?: 'admin' | 'member';
  }
): MockUser {
  const now = new Date().toISOString();
  const user: MockUser = {
    id: crypto.randomUUID(),
    name: data.name,
    email: data.email.trim().toLowerCase(),
    provider: data.provider,
    role: data.role ?? (db.users.length === 0 ? 'admin' : 'member'),
    status: 'active',
    createdAt: now,
    lastLoginAt: now,
    passwordDigest: data.password ? digest(data.password) : '',
  };
  db.users.push(user);
  return user;
}

function decodeCredential(credential?: string): { email?: string; name?: string } {
  if (!credential) return {};
  try {
    const payload = credential.split('.')[1];
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(normalized)
        .split('')
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json) as { email?: string; name?: string };
  } catch {
    return {};
  }
}

export const mockApi = {
  async bootstrap(): Promise<BootstrapInfo> {
    await wait(150);
    return {
      appName: 'AFL Engenharia',
      googleClientId: '',
      devMode: true,
      googleSessionAvailable: true,
    };
  },

  async signUp(input: SignUpInput): Promise<AuthSession> {
    await wait();
    const db = readDb();
    if (findUser(db, input.email)) {
      throw new ApiError(
        'email_in_use',
        'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.'
      );
    }
    const user = createUser(db, {
      name: input.name.trim(),
      email: input.email,
      password: input.password,
      provider: 'password',
    });
    const session = createSession(db, user);
    writeDb(db);
    return session;
  },

  async signIn(input: SignInInput): Promise<AuthSession> {
    await wait();
    const db = readDb();
    const user = findUser(db, input.email);
    if (!user || !user.passwordDigest || user.passwordDigest !== digest(input.password)) {
      throw new ApiError('invalid_credentials', 'E-mail ou senha incorretos.');
    }
    if (user.status !== 'active') {
      throw new ApiError('account_disabled', 'Esta conta está desativada.');
    }
    user.lastLoginAt = new Date().toISOString();
    const session = createSession(db, user);
    writeDb(db);
    return session;
  },

  async signInWithGoogle(credential?: string): Promise<AuthSession> {
    await wait();
    const db = readDb();
    const identity = decodeCredential(credential);
    const email = (identity.email || GOOGLE_DEMO.email).toLowerCase();
    const name = identity.name || (identity.email ? email.split('@')[0] : GOOGLE_DEMO.name);
    let user = findUser(db, email);
    if (!user) {
      user = createUser(db, { name, email, password: '', provider: 'google' });
    }
    user.lastLoginAt = new Date().toISOString();
    if (!user.name) user.name = name;
    const session = createSession(db, user);
    writeDb(db);
    return session;
  },

  async requestPasswordReset(email: string): Promise<ResetRequestResult> {
    await wait();
    const db = readDb();
    const user = findUser(db, email);
    if (!user) return { delivered: true };

    const token =
      crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    db.resets[token] = {
      userId: user.id,
      expiresAt: Date.now() + 30 * 60 * 1000,
      used: false,
    };
    writeDb(db);
    return {
      delivered: true,
      devToken: token,
      resetLink: `#/reset?token=${encodeURIComponent(token)}`,
      emailSent: false,
    };
  },

  async updateProfile(
    token: string,
    input: UpdateProfileInput
  ): Promise<{ user: AuthUser }> {
    await wait();
    const db = readDb();
    const user = findSessionUser(db, token);
    if (!user || user.status !== 'active') {
      throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }

    const name = input.name.trim().replace(/\s+/g, ' ');
    const email = input.email.trim().toLowerCase();
    if (name.split(' ').length < 2) {
      throw new ApiError('invalid_name', 'Informe nome e sobrenome.');
    }
    if (user.email !== email) {
      if (user.provider === 'google') {
        throw new ApiError(
          'email_locked_google',
          'O e-mail desta conta é gerenciado pelo Google e não pode ser alterado aqui.'
        );
      }
      if (db.users.some((candidate) => candidate.email === email && candidate.id !== user.id)) {
        throw new ApiError('email_in_use', 'Já existe uma conta com este e-mail.');
      }
    }

    user.name = name;
    user.email = email;
    writeDb(db);
    return { user: toPublicUser(user) };
  },

  async changePassword(
    token: string,
    input: ChangePasswordInput
  ): Promise<{ changed: boolean; user: AuthUser }> {
    await wait();
    const db = readDb();
    const user = findSessionUser(db, token);
    if (!user || user.status !== 'active') {
      throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    if (user.passwordDigest && user.passwordDigest !== digest(input.currentPassword)) {
      throw new ApiError('invalid_password', 'A senha atual está incorreta.');
    }

    user.passwordDigest = digest(input.newPassword);
    Object.keys(db.sessions).forEach((sessionToken) => {
      if (db.sessions[sessionToken] === user.id && sessionToken !== token) {
        delete db.sessions[sessionToken];
      }
    });
    writeDb(db);
    return { changed: true, user: toPublicUser(user) };
  },

  async listUsers(token: string): Promise<{ users: AuthUser[] }> {
    await wait(250);
    const db = readDb();
    requireMockAdmin(db, token);
    const users = db.users
      .map(toPublicUser)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    return { users };
  },

  async createManagedUser(
    token: string,
    input: CreateManagedUserInput
  ): Promise<{ user: AuthUser }> {
    await wait();
    const db = readDb();
    requireMockAdmin(db, token);

    const name = input.name.trim().replace(/\s+/g, ' ');
    const email = input.email.trim().toLowerCase();
    if (name.split(' ').length < 2) {
      throw new ApiError('invalid_name', 'Informe nome e sobrenome.');
    }
    if (findUser(db, email)) {
      throw new ApiError('email_in_use', 'Já existe uma conta com este e-mail.');
    }

    const user = createUser(db, {
      name,
      email,
      password: input.password,
      provider: 'password',
      role: input.role === 'admin' ? 'admin' : 'member',
    });
    writeDb(db);
    return { user: toPublicUser(user) };
  },

  async updateManagedUser(
    token: string,
    userId: string,
    input: UpdateManagedUserInput
  ): Promise<{ user: AuthUser }> {
    await wait();
    const db = readDb();
    const admin = requireMockAdmin(db, token);
    const target = db.users.find((user) => user.id === userId);
    if (!target) {
      throw new ApiError('not_found', 'Usuário não encontrado.');
    }

    const name = input.name.trim().replace(/\s+/g, ' ');
    const email = input.email.trim().toLowerCase();
    if (name.split(' ').length < 2) {
      throw new ApiError('invalid_name', 'Informe nome e sobrenome.');
    }
    if (
      target.email !== email &&
      db.users.some((user) => user.email === email && user.id !== target.id)
    ) {
      throw new ApiError('email_in_use', 'Já existe uma conta com este e-mail.');
    }
    if (target.email !== email && target.provider === 'google') {
      throw new ApiError(
        'email_locked_google',
        'O e-mail de uma conta Google não pode ser alterado por aqui.'
      );
    }

    const isSelf = target.id === admin.id;
    if (isSelf && (input.role !== 'admin' || input.status !== 'active')) {
      throw new ApiError(
        'cannot_change_self',
        'Você não pode remover seu próprio acesso de administrador.'
      );
    }

    const wasActiveAdmin =
      target.role === 'admin' && target.status === 'active';
    const losesAdmin = input.role !== 'admin' || input.status !== 'active';
    if (wasActiveAdmin && losesAdmin && countMockActiveAdmins(db) <= 1) {
      throw new ApiError(
        'last_admin',
        'É necessário manter pelo menos um administrador ativo.'
      );
    }

    target.name = name;
    target.email = email;
    target.role = input.role === 'admin' ? 'admin' : 'member';
    target.status = input.status === 'disabled' ? 'disabled' : 'active';

    if (target.status !== 'active') {
      Object.keys(db.sessions).forEach((sessionToken) => {
        if (db.sessions[sessionToken] === target.id) {
          delete db.sessions[sessionToken];
        }
      });
    }

    writeDb(db);
    return { user: toPublicUser(target) };
  },

  async deleteManagedUser(
    token: string,
    userId: string
  ): Promise<{ deleted: boolean }> {
    await wait();
    const db = readDb();
    const admin = requireMockAdmin(db, token);
    const target = db.users.find((user) => user.id === userId);
    if (!target) {
      throw new ApiError('not_found', 'Usuário não encontrado.');
    }
    if (target.id === admin.id) {
      throw new ApiError(
        'cannot_delete_self',
        'Você não pode excluir sua própria conta.'
      );
    }
    if (
      target.role === 'admin' &&
      target.status === 'active' &&
      countMockActiveAdmins(db) <= 1
    ) {
      throw new ApiError(
        'last_admin',
        'É necessário manter pelo menos um administrador ativo.'
      );
    }

    Object.keys(db.sessions).forEach((sessionToken) => {
      if (db.sessions[sessionToken] === target.id) {
        delete db.sessions[sessionToken];
      }
    });
    db.users = db.users.filter((user) => user.id !== target.id);
    writeDb(db);
    return { deleted: true };
  },

  async resetPassword(token: string, password: string): Promise<{ email: string }> {
    await wait();
    const db = readDb();
    const reset = db.resets[token];
    if (!reset) {
      throw new ApiError('invalid_token', 'O link de redefinição é inválido ou expirou.');
    }
    if (reset.used) {
      throw new ApiError('token_used', 'Este link de redefinição já foi utilizado.');
    }
    if (reset.expiresAt <= Date.now()) {
      throw new ApiError('token_expired', 'Este link de redefinição expirou. Solicite um novo.');
    }
    const user = db.users.find((candidate) => candidate.id === reset.userId);
    if (!user) {
      throw new ApiError('invalid_token', 'O link de redefinição é inválido ou expirou.');
    }
    user.passwordDigest = digest(password);
    reset.used = true;
    Object.keys(db.sessions).forEach((sessionToken) => {
      if (db.sessions[sessionToken] === user.id) delete db.sessions[sessionToken];
    });
    writeDb(db);
    return { email: user.email };
  },

  async me(token: string): Promise<{ user: AuthUser }> {
    await wait(250);
    const db = readDb();
    const userId = db.sessions[token];
    const user = db.users.find((candidate) => candidate.id === userId);
    if (!user || user.status !== 'active') {
      throw new ApiError('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    return { user: toPublicUser(user) };
  },

  async signOut(token: string): Promise<void> {
    await wait(120);
    const db = readDb();
    delete db.sessions[token];
    writeDb(db);
  },
};
