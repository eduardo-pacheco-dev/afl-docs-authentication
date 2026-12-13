import { Tag, Tile } from '@carbon/react';
import { UserAvatar } from '@carbon/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { AppHeader } from '../components/AppHeader';
import { formatDateTime } from '../lib/format';

export function ProfilePage() {
  const { user } = useAuth();

  if (!user) return null;

  const isGoogle = user.provider === 'google';
  const providerLabel = isGoogle ? 'Google SSO' : 'E-mail e senha';

  return (
    <div className="profile-shell">
      <AppHeader />

      <main className="profile-main">
        <section className="profile-hero" aria-labelledby="profile-name">
          <span className="profile-avatar" aria-hidden="true">
            <UserAvatar size={48} />
          </span>

          <div className="profile-identity">
            <p className="auth-eyebrow">
              <span className="auth-eyebrow__mark" aria-hidden="true" />
              Minha conta
            </p>
            <h1 id="profile-name" className="profile-name">
              {user.name}
            </h1>
            <p className="profile-email">{user.email}</p>
            <div className="profile-tags">
              <Tag type={isGoogle ? 'blue' : 'gray'}>{providerLabel}</Tag>
              <Tag type="green">Conta ativa</Tag>
            </div>
          </div>
        </section>

        <div className="profile-grid">
          <Tile className="profile-card">
            <div className="profile-card__header">
              <h2 className="profile-card__title">Dados pessoais</h2>
            </div>
            <dl className="profile-fields">
              <div className="profile-field">
                <dt>Nome completo</dt>
                <dd>{user.name}</dd>
              </div>
              <div className="profile-field">
                <dt>E-mail</dt>
                <dd>{user.email}</dd>
              </div>
              <div className="profile-field">
                <dt>Origem do acesso</dt>
                <dd>
                  <Tag type={isGoogle ? 'blue' : 'gray'}>{providerLabel}</Tag>
                </dd>
              </div>
              <div className="profile-field">
                <dt>Identificador da conta</dt>
                <dd className="profile-mono">{user.id}</dd>
              </div>
            </dl>
          </Tile>

          <Tile className="profile-card">
            <div className="profile-card__header">
              <h2 className="profile-card__title">Sessão</h2>
            </div>
            <dl className="profile-fields">
              <div className="profile-field">
                <dt>Conta criada em</dt>
                <dd>{formatDateTime(user.createdAt)}</dd>
              </div>
              <div className="profile-field">
                <dt>Último acesso</dt>
                <dd>{formatDateTime(user.lastLoginAt)}</dd>
              </div>
              <div className="profile-field">
                <dt>Status</dt>
                <dd>
                  <Tag type="green">Ativa</Tag>
                </dd>
              </div>
            </dl>
            <p className="profile-card__note">
              Para encerrar a sessão, use o menu da conta no cabeçalho e
              selecione <strong>Sair</strong>.
            </p>
          </Tile>
        </div>

        <p className="profile-note">
          Seus dados de acesso são persistidos na planilha de autenticação do
          Google Sheets. Alterações de perfil e permissões serão adicionadas nas
          próximas etapas do AFL Docs.
        </p>
      </main>
    </div>
  );
}
