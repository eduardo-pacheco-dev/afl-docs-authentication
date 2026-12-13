import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loading } from '@carbon/react';
import { useAuth } from './auth/AuthProvider';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { AccountPage } from './pages/AccountPage';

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
  if (status === 'authenticated') return <Navigate to="/conta" replace />;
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
        path="/conta"
        element={
          <RequireAuth>
            <AccountPage />
          </RequireAuth>
        }
      />
      <Route
        path="*"
        element={
          <Navigate
            to={status === 'authenticated' ? '/conta' : '/signin'}
            replace
          />
        }
      />
    </Routes>
  );
}
