import { Suspense } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerCheckinPage from '@/components/Producer/ProducerCheckinPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <Suspense
        fallback={
          <div className="min-h-screen bg-bg-primary flex items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
          </div>
        }
      >
        <ProducerCheckinPage />
      </Suspense>
    </ProtectedRoute>
  )
}
