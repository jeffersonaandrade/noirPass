import ProtectedRoute from '@/components/ProtectedRoute'
import HelpPage from '@/components/pages/HelpPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <HelpPage />
    </ProtectedRoute>
  )
}
