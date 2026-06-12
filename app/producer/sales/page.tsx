import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerSalesPage from '@/components/Producer/ProducerSalesPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <ProducerSalesPage />
    </ProtectedRoute>
  )
}
