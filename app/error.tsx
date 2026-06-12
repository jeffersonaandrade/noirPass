'use client'

import { useEffect } from 'react'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error('[ErrorBoundary]', error)
    }
  }, [error])

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary px-4">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-6">⚠️</div>
        <h2 className="text-heading-xl font-bold text-text-primary mb-3">Algo deu errado</h2>
        <p className="text-body-md text-text-secondary mb-6">
          Ocorreu um erro inesperado. Tente novamente ou volte para a página inicial.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-6 py-2.5 bg-gradient-brand text-white rounded-lg font-semibold hover:brightness-110 transition-all"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="px-6 py-2.5 border border-border-subtle text-text-secondary rounded-lg hover:bg-bg-elevated transition-all"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  )
}
