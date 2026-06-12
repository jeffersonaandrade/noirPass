import { redactObject, redactValue } from './log-redact'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogContext {
  module?: string
  operation?: string
  requestId?: string
  userId?: string
  orderId?: string
  eventId?: string
  provider?: string
  code?: string
  httpStatus?: number
  route?: string
  [key: string]: unknown
}

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  context?: LogContext
}

function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development'
}

function sanitizeContext(context?: LogContext): LogContext | undefined {
  if (!context) return undefined
  return redactObject(context) as LogContext
}

function writeLog(level: LogLevel, message: string, context?: LogContext): void {
  if (level === 'debug' && !isDevelopment()) return

  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    context: sanitizeContext(context),
  }

  const output = JSON.stringify(entry)

  switch (level) {
    case 'error':
      console.error(output)
      break
    case 'warn':
      console.warn(output)
      break
    default:
      console.log(output)
  }
}

/**
 * Distingue um erro (Error ou objeto erro-like com `message`/`stack`) de um
 * objeto de contexto passado como segundo argumento de warn/error.
 */
function isErrorLike(value: unknown): boolean {
  if (value instanceof Error) return true
  if (!value || typeof value !== 'object') return true
  return 'message' in value || 'stack' in value
}

function createLogger(baseContext: LogContext = {}) {
  return {
    debug(message: string, context?: LogContext) {
      writeLog('debug', message, { ...baseContext, ...context })
    },
    info(message: string, context?: LogContext) {
      writeLog('info', message, { ...baseContext, ...context })
    },
    warn(message: string, err?: unknown, context?: LogContext) {
      if (context === undefined && err !== undefined && !isErrorLike(err)) {
        // Chamada na forma warn(message, context): preserva o contexto em vez
        // de descartá-lo tratando-o como erro.
        writeLog('warn', message, { ...baseContext, ...(err as LogContext) })
        return
      }
      const ctx: LogContext = { ...baseContext, ...context }
      if (err instanceof Error) {
        ctx.errorName = err.name
        ctx.errorMessage = redactValue(err.message) as string
      } else if (err && typeof err === 'object') {
        const obj = err as Record<string, unknown>
        if ('code' in obj) ctx.dbCode = obj.code
        if ('message' in obj) ctx.errorMessage = redactValue(obj.message) as string
      }
      writeLog('warn', message, ctx)
    },
    error(message: string, err?: unknown, context?: LogContext) {
      const errContext: LogContext = { ...baseContext, ...context }

      if (err instanceof Error) {
        errContext.errorName = err.name
        errContext.errorMessage = redactValue(err.message) as string
        if (isDevelopment() && err.stack) {
          errContext.stack = err.stack
        }
      } else if (err && typeof err === 'object') {
        const obj = err as Record<string, unknown>
        if ('code' in obj) errContext.dbCode = obj.code
        if ('message' in obj) errContext.errorMessage = redactValue(obj.message) as string
        if ('hint' in obj) errContext.dbHint = obj.hint
      }

      writeLog('error', message, errContext)
    },
    child(context: LogContext) {
      return createLogger({ ...baseContext, ...context })
    },
  }
}

export const logger = createLogger()

export type Logger = ReturnType<typeof createLogger>
