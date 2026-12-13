import { useState, type FormEvent } from 'react';
import { Button, Form, InlineNotification, Stack, TextInput } from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { AuthLayout } from '../components/AuthLayout';
import { FormError } from '../components/FormAlert';
import { TextLink } from '../components/TextLink';
import { errorMessage } from '../lib/errors';
import type { ResetRequestResult } from '../lib/types';
import { validateEmail } from '../lib/validation';

export function RecoveryPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<ResetRequestResult | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    const emailIssue = validateEmail(email);
    if (emailIssue) {
      setError(emailIssue);
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.requestPasswordReset(email);
      setSent(result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout
        eyebrow="Recuperação de acesso"
        title="Verifique seu e-mail"
        description="Se existir uma conta vinculada a este endereço, enviaremos as instruções para redefinir a senha."
        footer={
          <p className="auth-switch">
            <TextLink to="/signin">Voltar para o login</TextLink>
          </p>
        }
      >
        <InlineNotification
          className="auth-alert"
          kind="success"
          lowContrast
          role="status"
          title="Pedido registrado"
          subtitle={`Link válido por 30 minutos. Confira também a caixa de spam de ${email}.`}
          hideCloseButton
        />

        {sent.devToken ? (
          <div className="auth-devbox">
            <p className="auth-devbox__label">Ambiente de desenvolvimento</p>
            <p className="auth-devbox__text">
              O envio de e-mail não está disponível aqui. Use o link abaixo para
              concluir a redefinição.
            </p>
            <Button
              kind="secondary"
              size="md"
              onClick={() =>
                navigate(
                  `/reset?token=${encodeURIComponent(sent.devToken as string)}`
                )
              }
            >
              Redefinir senha agora
            </Button>
          </div>
        ) : null}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Recuperação de acesso"
      title="Esqueceu sua senha?"
      description="Informe o e-mail da sua conta. Enviaremos um link seguro para criar uma nova senha."
      footer={
        <p className="auth-switch">
          Lembrou a senha? <TextLink to="/signin">Voltar para o login</TextLink>
        </p>
      }
    >
      <FormError message={error} />

      <Form onSubmit={handleSubmit} className="auth-form__form">
        <Stack gap={5}>
          <TextInput
            id="recovery-email"
            type="email"
            size="lg"
            labelText="E-mail"
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <Button
            type="submit"
            size="lg"
            className="auth-submit"
            renderIcon={ArrowRight}
            disabled={submitting}
          >
            {submitting ? 'Enviando…' : 'Enviar link de recuperação'}
          </Button>
        </Stack>
      </Form>
    </AuthLayout>
  );
}
