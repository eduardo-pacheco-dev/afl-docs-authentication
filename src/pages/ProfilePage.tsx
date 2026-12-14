import { useState } from 'react';
import {
  Button,
  InlineNotification,
  Modal,
  PasswordInput,
  Stack,
  Tag,
  TextInput,
  Tile,
} from '@carbon/react';
import { Edit, Password, UserAvatar } from '@carbon/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { AppHeader } from '../components/AppHeader';
import { FormError } from '../components/FormAlert';
import { errorMessage } from '../lib/errors';
import { formatDateTime } from '../lib/format';
import {
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts.shift() ?? '';
  return { firstName, lastName: parts.join(' ') };
}

export function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();

  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(
    null
  );

  if (!user) return null;

  const isGoogle = user.provider === 'google';

  const openProfileModal = () => {
    const parts = splitName(user.name);
    setFirstName(parts.firstName);
    setLastName(parts.lastName);
    setEmail(user.email);
    setProfileError(null);
    setProfileOpen(true);
  };

  const closeProfileModal = () => {
    if (!savingProfile) setProfileOpen(false);
  };

  const handleProfileSubmit = async () => {
    if (savingProfile) return;
    setProfileError(null);

    const first = firstName.trim();
    const last = lastName.trim();
    if (!first) {
      setProfileError('Informe seu nome.');
      return;
    }
    if (!last) {
      setProfileError('Informe seu sobrenome.');
      return;
    }

    const name = `${first} ${last}`.replace(/\s+/g, ' ');
    const nameIssue = validateName(name);
    if (nameIssue) {
      setProfileError(nameIssue);
      return;
    }
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setProfileError(emailIssue);
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({ name, email });
      setProfileOpen(false);
      setNotice({
        title: 'Perfil atualizado',
        message: 'Seus dados foram atualizados com sucesso.',
      });
    } catch (error) {
      setProfileError(errorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const openPasswordModal = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmation('');
    setPasswordError(null);
    setPasswordOpen(true);
  };

  const closePasswordModal = () => {
    if (!savingPassword) setPasswordOpen(false);
  };

  const handlePasswordSubmit = async () => {
    if (savingPassword) return;
    setPasswordError(null);

    if (user.hasPassword && !currentPassword) {
      setPasswordError('Informe sua senha atual.');
      return;
    }
    const passwordIssue =
      validatePassword(newPassword) ||
      validatePasswordConfirmation(newPassword, confirmation);
    if (passwordIssue) {
      setPasswordError(passwordIssue);
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPasswordOpen(false);
      setNotice({
        title: 'Senha alterada',
        message: 'Sua nova senha já está ativa.',
      });
    } catch (error) {
      setPasswordError(errorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  };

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
              <Tag type="green">Conta ativa</Tag>
            </div>
          </div>
        </section>

        {notice ? (
          <InlineNotification
            className="profile-notice"
            kind="success"
            lowContrast
            title={notice.title}
            subtitle={notice.message}
            onCloseButtonClick={() => setNotice(null)}
          />
        ) : null}

        <div className="profile-grid">
          <Tile className="profile-card">
            <div className="profile-card__header">
              <h2 className="profile-card__title">Dados pessoais</h2>
              <Button
                kind="ghost"
                size="sm"
                renderIcon={Edit}
                onClick={openProfileModal}
              >
                Editar perfil
              </Button>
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
          </Tile>

          <Tile className="profile-card profile-card--security">
            <div className="profile-card__header">
              <h2 className="profile-card__title">Segurança</h2>
              <Button
                kind="ghost"
                size="sm"
                renderIcon={Password}
                onClick={openPasswordModal}
              >
                Alterar senha
              </Button>
            </div>
            <dl className="profile-fields">
              <div className="profile-field">
                <dt>Senha</dt>
                <dd>
                  {user.hasPassword
                    ? 'Definida'
                    : 'Não definida — sua conta usa o Google'}
                </dd>
              </div>
            </dl>
          </Tile>
        </div>
      </main>

      <Modal
        open={profileOpen}
        modalHeading="Editar perfil"
        modalLabel="Dados pessoais"
        primaryButtonText={savingProfile ? 'Salvando…' : 'Salvar alterações'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={savingProfile}
        onRequestClose={closeProfileModal}
        onRequestSubmit={handleProfileSubmit}
        selectorPrimaryFocus="#profile-first-name"
        preventCloseOnClickOutside
        size="sm"
      >
        <FormError message={profileError} />
        <Stack gap={5}>
          <TextInput
            id="profile-first-name"
            labelText="Nome"
            size="lg"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <TextInput
            id="profile-last-name"
            labelText="Sobrenome"
            size="lg"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          <TextInput
            id="profile-email"
            type="email"
            labelText="E-mail"
            size="lg"
            spellCheck={false}
            value={email}
            disabled={isGoogle}
            helperText={
              isGoogle
                ? 'O e-mail é gerenciado pela sua conta Google e não pode ser alterado aqui.'
                : undefined
            }
            onChange={(event) => setEmail(event.target.value)}
          />
        </Stack>
      </Modal>

      <Modal
        open={passwordOpen}
        modalHeading="Alterar senha"
        modalLabel="Segurança"
        primaryButtonText={savingPassword ? 'Salvando…' : 'Salvar'}
        secondaryButtonText="Cancelar"
        primaryButtonDisabled={savingPassword}
        onRequestClose={closePasswordModal}
        onRequestSubmit={handlePasswordSubmit}
        selectorPrimaryFocus={
          user.hasPassword ? '#current-password' : '#new-password'
        }
        preventCloseOnClickOutside
        size="sm"
      >
        <FormError message={passwordError} />
        {!user.hasPassword ? (
          <p className="profile-modal-hint">
            Sua conta usa o Google. Defina uma senha para também entrar com
            e-mail e senha.
          </p>
        ) : null}
        <Stack gap={5}>
          {user.hasPassword ? (
            <PasswordInput
              id="current-password"
              labelText="Senha atual"
              size="lg"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              hidePasswordLabel="Ocultar senha"
              showPasswordLabel="Mostrar senha"
            />
          ) : null}
          <PasswordInput
            id="new-password"
            labelText="Nova senha"
            size="lg"
            autoComplete="new-password"
            helperText="Mínimo de 8 caracteres, com letras e números."
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />
          <PasswordInput
            id="confirm-password"
            labelText="Confirmar nova senha"
            size="lg"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />
        </Stack>
      </Modal>
    </div>
  );
}
