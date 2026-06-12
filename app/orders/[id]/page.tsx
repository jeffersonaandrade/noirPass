import ProtectedRoute from '@/components/ProtectedRoute'
import OrderDetailPage from '@/components/pages/OrderDetailPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <OrderDetailPage />
    </ProtectedRoute>
  )
}
