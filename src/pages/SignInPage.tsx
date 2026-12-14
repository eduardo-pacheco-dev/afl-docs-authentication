import { useCallback, useState, type FormEvent } from 'react';
import {
  Button,
  Checkbox,
  Form,
  PasswordInput,
  Stack,
  TextInput,
} from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { AuthLayout } from '../components/AuthLayout';
import { FormError, FormNotice } from '../components/FormAlert';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { TextLink } from '../components/TextLink';
import { errorMessage } from '../lib/errors';
import { validateEmail } from '../lib/validation';

interface LocationState {
  notice?: string;
  email?: string;
}

export function SignInPage() {
  const { signIn, signInWithGoogle, bootstrap, bootstrapReady } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }
    if (!password) {
      setError('Informe sua senha.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email, password, remember });
      navigate('/perfil', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = useCallback(
    async (credential?: string) => {
      setError(null);
      setGoogleBusy(true);
      try {
        await signInWithGoogle(credential);
        navigate('/perfil', { replace: true });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setGoogleBusy(false);
      }
    },
    [navigate, signInWithGoogle]
  );

  return (
    <AuthLayout
      eyebrow="Bem-vindo de volta"
      title="Entrar na AFL Engenharia"
      description="Use sua conta corporativa ou entre com e-mail e senha para acessar a biblioteca técnica."
      footer={
        <p className="auth-switch">
          Ainda não tem uma conta? <TextLink to="/signup">Criar conta</TextLink>
        </p>
      }
    >
      {state?.notice ? (
        <FormNotice title="Tudo certo" message={state.notice} />
      ) : null}

      <FormError message={error} />

      <Form onSubmit={handleSubmit} className="auth-form__form">
        <Stack gap={5}>
          <TextInput
            id="signin-email"
            type="email"
            size="lg"
            labelText="E-mail"
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <PasswordInput
            id="signin-password"
            size="lg"
            labelText="Senha"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />

          <div className="auth-row-between">
            <Checkbox
              id="signin-remember"
              labelText="Manter sessão ativa"
              checked={remember}
              onChange={(_event, { checked }) => setRemember(checked)}
            />
            <TextLink to="/recovery" className="auth-inline-link">
              Esqueci minha senha
            </TextLink>
          </div>

          <Button
            type="submit"
            size="lg"
            className="auth-submit"
            renderIcon={ArrowRight}
            disabled={submitting || googleBusy}
          >
            {submitting ? 'Entrando…' : 'Entrar'}
          </Button>
        </Stack>
      </Form>

      <div className="auth-divider">
        <span>ou</span>
      </div>

      <GoogleSignInButton
        clientId={bootstrap.googleClientId}
        sessionAvailable={bootstrap.googleSessionAvailable}
        ready={bootstrapReady}
        busy={googleBusy}
        disabled={submitting}
        onCredential={handleGoogle}
      />
    </AuthLayout>
  );
}
