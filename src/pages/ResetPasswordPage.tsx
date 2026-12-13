import { useState, type FormEvent } from 'react';
import { Button, Form, Stack, PasswordInput } from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { AuthLayout } from '../components/AuthLayout';
import { FormError, FormNotice } from '../components/FormAlert';
import { TextLink } from '../components/TextLink';
import { errorMessage } from '../lib/errors';
import {
  PASSWORD_MIN_LENGTH,
  validatePassword,
  validatePasswordConfirmation,
} from '../lib/validation';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    const issue =
      validatePassword(password) ||
      validatePasswordConfirmation(password, confirmation);
    if (issue) {
      setError(issue);
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.resetPassword(token, password);
      setAccountEmail(result.email);
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout
        eyebrow="Recuperação de acesso"
        title="Link inválido"
        description="Este endereço não contém um token de redefinição válido. Solicite um novo link."
        footer={
          <p className="auth-switch">
            <TextLink to="/recovery">Solicitar novo link</TextLink>
          </p>
        }
      >
        <FormError message="O link de redefinição é inválido ou expirou." />
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout
        eyebrow="Recuperação de acesso"
        title="Senha redefinida"
        description="Sua nova senha já está ativa. Por segurança, encerramos todas as sessões anteriores desta conta."
        footer={
          <p className="auth-switch">
            <TextLink to="/signin">Voltar para o login</TextLink>
          </p>
        }
      >
        <FormNotice
          title="Tudo certo"
          message="Entre novamente usando a senha que você acabou de definir."
        />
        <Button
          size="lg"
          className="auth-submit"
          renderIcon={ArrowRight}
          onClick={() =>
            navigate('/signin', {
              replace: true,
              state: {
                notice: 'Senha redefinida com sucesso. Entre com sua nova senha.',
                email: accountEmail,
              },
            })
          }
        >
          Ir para o login
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Recuperação de acesso"
      title="Criar nova senha"
      description="Defina uma senha forte para proteger o acesso à documentação técnica."
      footer={
        <p className="auth-switch">
          <TextLink to="/signin">Voltar para o login</TextLink>
        </p>
      }
    >
      <FormError message={error} />

      <Form onSubmit={handleSubmit} className="auth-form__form">
        <Stack gap={5}>
          <PasswordInput
            id="reset-password"
            size="lg"
            labelText="Nova senha"
            autoComplete="new-password"
            helperText={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres, com letras e números.`}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />

          <PasswordInput
            id="reset-confirmation"
            size="lg"
            labelText="Confirmar nova senha"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            hidePasswordLabel="Ocultar senha"
            showPasswordLabel="Mostrar senha"
          />

          <Button
            type="submit"
            size="lg"
            className="auth-submit"
            renderIcon={ArrowRight}
            disabled={submitting}
          >
            {submitting ? 'Salvando…' : 'Redefinir senha'}
          </Button>
        </Stack>
      </Form>
    </AuthLayout>
  );
}
