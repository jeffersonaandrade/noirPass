interface ApiErrorBody {
  error?: string
  message?: string
}

interface AxiosLikeError {
  response?: {
    status?: number
    data?: ApiErrorBody
  }
  message?: string
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Requisição inválida',
  401: 'Não autorizado',
  403: 'Acesso negado',
  404: 'Recurso não encontrado',
  409: 'Conflito na operação',
  422: 'Dados inválidos',
  500: 'Erro interno do servidor',
  502: 'Serviço temporariamente indisponível',
}

export function getApiErrorMessage(error: unknown, fallback = 'Ocorreu um erro inesperado'): string {
  if (typeof error === 'string') return error || fallback
  if (!error || typeof error !== 'object') return fallback

  const err = error as AxiosLikeError

  if (err.response?.data?.error) {
    return err.response.data.error
  }

  if (err.response?.data?.message) {
    return err.response.data.message
  }

  const status = err.response?.status
  if (status && STATUS_MESSAGES[status]) {
    return STATUS_MESSAGES[status]
  }

  if (err.message && !err.message.startsWith('Request failed with status code')) {
    return err.message
  }

  return fallback
}

export function devLogError(context: string, error: unknown): void {
  if (process.env.NODE_ENV === 'development') {
    console.error(`[${context}]`, error)
  }
}
