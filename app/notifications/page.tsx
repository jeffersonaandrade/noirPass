import ProtectedRoute from '@/components/ProtectedRoute'
import NotificationsPage from '@/components/pages/NotificationsPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <NotificationsPage />
    </ProtectedRoute>
  )
}
