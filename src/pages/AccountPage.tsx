import { useState } from 'react';
import { Button, Tag, Tile } from '@carbon/react';
import { Logout } from '@carbon/icons-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { formatDateTime, firstName } from '../lib/format';

export function AccountPage() {
  const { user, signOut, bootstrap } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const isGoogle = user.provider === 'google';

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
    } finally {
      navigate('/signin', { replace: true });
    }
  };

  return (
    <div className="account-shell">
      <header className="account-header">
        <span className="account-wordmark">
          <span className="auth-wordmark__glyph" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          {bootstrap.appName}
        </span>
        <Button
          kind="ghost"
          size="md"
          renderIcon={Logout}
          onClick={handleSignOut}
          disabled={busy}
        >
          {busy ? 'Saindo…' : 'Sair'}
        </Button>
      </header>

      <main className="account-main">
        <p className="auth-eyebrow">
          <span className="auth-eyebrow__mark" aria-hidden="true" />
          Sessão ativa
        </p>
        <h1 className="account-title">Olá, {firstName(user.name)}.</h1>
        <p className="account-lede">
          Seu acesso está autenticado. As contas, sessões e tokens de
          recuperação são persistidos em uma planilha do Google Sheets.
        </p>

        <Tile className="account-card">
          <div className="account-card__header">
            <h2 className="account-card__title">Dados da conta</h2>
            <Tag type="green">Ativa</Tag>
          </div>

          <dl className="account-grid">
            <div className="account-field">
              <dt>Nome</dt>
              <dd>{user.name}</dd>
            </div>
            <div className="account-field">
              <dt>E-mail</dt>
              <dd>{user.email}</dd>
            </div>
            <div className="account-field">
              <dt>Origem do acesso</dt>
              <dd>
                <Tag type={isGoogle ? 'blue' : 'gray'}>
                  {isGoogle ? 'Google SSO' : 'E-mail e senha'}
                </Tag>
              </dd>
            </div>
            <div className="account-field">
              <dt>Conta criada em</dt>
              <dd>{formatDateTime(user.createdAt)}</dd>
            </div>
            <div className="account-field">
              <dt>Último acesso</dt>
              <dd>{formatDateTime(user.lastLoginAt)}</dd>
            </div>
            <div className="account-field">
              <dt>Identificador</dt>
              <dd className="account-mono">{user.id}</dd>
            </div>
          </dl>
        </Tile>

        <div className="account-note">
          <h2 className="account-note__title">Sobre esta área</h2>
          <p>
            Esta é a área autenticada de exemplo. A partir daqui você pode
            evoluir para o catálogo de documentos, mantendo o mesmo contexto de
            sessão e as mesmas regras de autorização.
          </p>
        </div>
      </main>
    </div>
  );
}
