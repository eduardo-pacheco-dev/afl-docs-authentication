export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: 'password' | 'google' | string;
  role: 'admin' | 'member';
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  hasPassword: boolean;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface BootstrapInfo {
  appName: string;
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

export interface UpdateProfileInput {
  name: string;
  email: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface CreateManagedUserInput {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'member';
}

export interface UpdateManagedUserInput {
  name: string;
  email: string;
  role: 'admin' | 'member';
  status: 'active' | 'disabled';
}

export interface ResetRequestResult {
  delivered: boolean;
  devToken?: string;
  resetLink?: string;
  emailSent?: boolean;
}

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';
