import { useState, type FormEvent } from 'react';
import {
  Button,
  Checkbox,
  Form,
  PasswordInput,
  Stack,
  TextInput,
} from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { AuthLayout } from '../components/AuthLayout';
import { FormError } from '../components/FormAlert';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { TextLink } from '../components/TextLink';
import { errorMessage } from '../lib/errors';
import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';

export function SignUpPage() {
  const { signUp, signInWithGoogle, bootstrap, bootstrapReady } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const issue =
      validateName(name) ||
      validateEmail(email) ||
      validatePassword(password) ||
      validatePasswordConfirmation(password, confirmation) ||
      (accepted ? null : 'Aceite os termos de uso para criar sua conta.');

    if (issue) {
      setError(issue);
      return;
    }

    setSubmitting(true);
    try {
      await signUp({ name, email, password });
      navigate('/inicio', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async (credential?: string) => {
    setError(null);
    setGoogleBusy(true);
    try {
      await signInWithGoogle(credential);
      navigate('/inicio', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Primeiro acesso"
      title="Criar sua conta"
      description="Cadastre-se para consultar normas, especificações e procedimentos da engenharia."
      footer={
        <p className="auth-switch">
          Já tem uma conta? <TextLink to="/signin">Entrar</TextLink>
        </p>
      }
    >
      <FormError message={error} />

      <Form onSubmit={handleSubmit} className="auth-form__form">
        <Stack gap={5}>
          <TextInput
            id="signup-name"
            size="lg"
            labelText="Nome completo"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          <TextInput
            id="signup-email"
            type="email"
            size="lg"
            labelText="E-mail"
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <PasswordInput
            id="signup-password"
            size="lg"
            labelText="Senha"
            autoComplete="new-password"
            helperText={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres, com letras e números.`}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />

          <PasswordInput
            id="signup-confirmation"
            size="lg"
            labelText="Confirmar senha"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />

          <Checkbox
            id="signup-terms"
            labelText="Li e aceito os termos de uso e a política de privacidade."
            checked={accepted}
            onChange={(_event, { checked }) => setAccepted(checked)}
          />

          <p className="auth-terms__links">
            Leia os{' '}
            <Link to="/termos" target="_blank" rel="noreferrer">
              Termos de Uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" target="_blank" rel="noreferrer">
              Política de Privacidade
            </Link>
            .
          </p>

          <Button
            type="submit"
            size="lg"
            className="auth-submit"
            renderIcon={ArrowRight}
            disabled={submitting || googleBusy}
          >
            {submitting ? 'Criando conta…' : 'Criar conta'}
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
