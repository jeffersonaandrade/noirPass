'use client'

import React from 'react'
import { CloudOff, RefreshCw } from 'lucide-react'

interface ApiErrorStateProps {
  onRetry?: () => void
  /** Variante compacta para blocos menores (stats, seções) */
  compact?: boolean
  title?: string
  description?: string
}

const ApiErrorState: React.FC<ApiErrorStateProps> = ({
  onRetry,
  compact = false,
  title = 'Não conseguimos carregar os dados agora',
  description = 'Tente novamente em alguns instantes.',
}) => {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-subtle bg-bg-card px-4 py-3">
        <div className="flex items-center gap-2.5 text-body-sm text-text-secondary">
          <CloudOff className="h-4 w-4 shrink-0 text-text-muted" />
          <span>{title}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-brand-primary hover:text-brand-secondary transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center rounded-card border border-border-subtle bg-bg-card px-6 py-16 text-center">
      <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated">
        <CloudOff className="h-6 w-6 text-text-muted" />
      </div>
      <h3 className="mb-2 text-heading-md font-semibold text-text-primary">{title}</h3>
      <p className="mb-6 max-w-sm text-body-md text-text-secondary">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-6 py-3 text-sm font-semibold text-white shadow-btn-cta hover:brightness-110 transition-all"
        >
          <RefreshCw className="h-4 w-4" />
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export default ApiErrorState
