import ProtectedRoute from '@/components/ProtectedRoute'
import WalletPage from '@/components/pages/WalletPage'

export default function Page() {
  return (
    <ProtectedRoute>
      <WalletPage />
    </ProtectedRoute>
  )
}
