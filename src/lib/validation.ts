const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_MIN_LENGTH = 8;

export function validateName(name: string): string | null {
  const value = name.trim().replace(/\s+/g, ' ');
  if (value.length < 2) return 'Informe seu nome completo.';
  if (value.length > 120) return 'O nome é muito longo.';
  return null;
}

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Informe seu e-mail.';
  if (!EMAIL_PATTERN.test(value)) return 'Informe um e-mail válido.';
  if (value.length > 254) return 'O e-mail é muito longo.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (password.length > 128) return 'A senha é muito longa.';
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Use pelo menos uma letra e um número na senha.';
  }
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string
): string | null {
  if (password !== confirmation) return 'As senhas não coincidem.';
  return null;
}
