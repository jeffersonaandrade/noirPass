import ProtectedRoute from '@/components/ProtectedRoute'
import ProducerParticipantsPage from '@/components/Producer/ProducerParticipantsPage'

export default function Page() {
  return (
    <ProtectedRoute requiredRole="PRODUCER">
      <ProducerParticipantsPage />
    </ProtectedRoute>
  )
}
