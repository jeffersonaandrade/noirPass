import ProtectedRoute from '@/components/ProtectedRoute'
import CreateEventPage from '@/components/pages/CreateEventPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <CreateEventPage />
    </ProtectedRoute>
  )
}
