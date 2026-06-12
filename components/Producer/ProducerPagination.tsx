'use client'

import React from 'react'

interface ProducerPaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const ProducerPagination: React.FC<ProducerPaginationProps> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null

  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-sm border border-border-subtle px-3 py-2 text-sm font-medium text-text-primary disabled:opacity-40"
      >
        Anterior
      </button>
      <span className="text-sm text-text-secondary">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-sm border border-border-subtle px-3 py-2 text-sm font-medium text-text-primary disabled:opacity-40"
      >
        Próxima
      </button>
    </div>
  )
}

export default ProducerPagination
