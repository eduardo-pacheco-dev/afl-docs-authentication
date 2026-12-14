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
  if (status === 'authenticated') return <Navigate to="/perfil" replace />;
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
      <Route
        path="/perfil"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route path="/conta" element={<Navigate to="/perfil" replace />} />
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
            to={status === 'authenticated' ? '/perfil' : '/signin'}
            replace
          />
        }
      />
    </Routes>
  );
}
