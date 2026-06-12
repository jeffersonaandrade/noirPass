import { Suspense } from 'react'
import CheckoutPageClient from '@/components/pages/CheckoutPage'

function CheckoutFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <p className="text-text-secondary">Carregando checkout...</p>
    </div>
  )
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  return (
    <Suspense fallback={<CheckoutFallback />}>
      <CheckoutPageClient orderId={orderId} />
    </Suspense>
  )
}
