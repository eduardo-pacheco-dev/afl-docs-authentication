import { InlineNotification } from '@carbon/react';

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <InlineNotification
      className="auth-alert"
      kind="error"
      lowContrast
      role="alert"
      title="Não foi possível continuar"
      subtitle={message}
      hideCloseButton
    />
  );
}

export function FormNotice({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <InlineNotification
      className="auth-alert"
      kind="success"
      lowContrast
      role="status"
      title={title}
      subtitle={message}
      hideCloseButton
    />
  );
}
