import ProtectedRoute from '@/components/ProtectedRoute'
import AdminPage from '@/components/pages/AdminPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <AdminPage />
    </ProtectedRoute>
  )
}
