import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loading } from '@carbon/react';
import { useAuth } from './auth/AuthProvider';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ProfilePage } from './pages/ProfilePage';
import { UsersPage } from './pages/UsersPage';
import { MainPage } from './pages/MainPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';

function FullScreenLoader() {
  return (
    <div className="app-loading">
      <Loading description="Verificando sessão" withOverlay={false} small />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status !== 'authenticated') return <Navigate to="/signin" replace />;
  return <>{children}</>;
}

function AnonymousOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'authenticated') return <Navigate to="/inicio" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  if (status !== 'authenticated') return <Navigate to="/signin" replace />;
  if (user?.role !== 'admin') return <Navigate to="/perfil" replace />;
  return <>{children}</>;
}

export default function App() {
  const { status } = useAuth();

  if (status === 'loading') return <FullScreenLoader />;

  return (
    <Routes>
      <Route
        path="/signin"
        element={
          <AnonymousOnly>
            <SignInPage />
          </AnonymousOnly>
        }
      />
      <Route
        path="/signup"
        element={
          <AnonymousOnly>
            <SignUpPage />
          </AnonymousOnly>
        }
      />
      <Route
        path="/recovery"
        element={
          <AnonymousOnly>
            <RecoveryPage />
          </AnonymousOnly>
        }
      />
      <Route path="/reset" element={<ResetPasswordPage />} />
      <Route path="/termos" element={<TermsPage />} />
      <Route path="/privacidade" element={<PrivacyPage />} />
      <Route path="/terms" element={<Navigate to="/termos" replace />} />
      <Route
        path="/privacy"
        element={<Navigate to="/privacidade" replace />}
      />
      <Route
        path="/inicio"
        element={
          <RequireAuth>
            <MainPage />
          </RequireAuth>
        }
      />
      <Route
        path="/perfil"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route path="/conta" element={<Navigate to="/inicio" replace />} />
      <Route path="/home" element={<Navigate to="/inicio" replace />} />
      <Route path="/app" element={<Navigate to="/inicio" replace />} />
      <Route path="/profile" element={<Navigate to="/perfil" replace />} />
      <Route
        path="/usuarios"
        element={
          <RequireAdmin>
            <UsersPage />
          </RequireAdmin>
        }
      />
      <Route path="/users" element={<Navigate to="/usuarios" replace />} />
      <Route
        path="*"
        element={
          <Navigate
            to={status === 'authenticated' ? '/inicio' : '/signin'}
            replace
          />
        }
      />
    </Routes>
  );
}
