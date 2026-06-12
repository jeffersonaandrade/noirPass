import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerEventDetailPage from '@/components/Producer/ProducerEventDetailPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <ProducerEventDetailPage />
    </ProtectedRoute>
  )
}
