/** Erro de API com código estável vindo do Apps Script ou do mock local. */
export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/** Extrai uma mensagem amigável de qualquer erro lançado pela aplicação. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Não foi possível concluir a operação. Tente novamente.';
}
