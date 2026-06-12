import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerPage from '@/components/pages/ProducerPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <ProducerPage />
    </ProtectedRoute>
  )
}
