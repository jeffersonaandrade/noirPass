import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerLotsPage from '@/components/Producer/ProducerLotsPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <ProducerLotsPage />
    </ProtectedRoute>
  )
}
