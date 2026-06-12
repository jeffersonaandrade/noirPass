import ProtectedRoute from '@/components/ProtectedRoute'
import OrdersPage from '@/components/pages/OrdersPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <OrdersPage />
    </ProtectedRoute>
  )
}
