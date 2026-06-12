import ProtectedRoute from '@/components/ProtectedRoute'
import TicketDetailPage from '@/components/pages/TicketDetailPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <TicketDetailPage />
    </ProtectedRoute>
  )
}
