'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, CreditCard, Wallet, XCircle } from 'lucide-react'
import { orderService } from '@/services/api'

interface CheckoutPageProps {
  orderId: string
}

type CheckoutStatus = 'loading' | 'pending' | 'paid' | 'cancelled' | 'error'

export default function CheckoutPageClient({ orderId }: CheckoutPageProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<CheckoutStatus>('loading')
  const [orderTotal, setOrderTotal] = useState<number | null>(null)
  const [pixCode, setPixCode] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let interval: ReturnType<typeof setInterval> | undefined

    async function startPolling() {
      interval = setInterval(async () => {
        try {
          const updated = await orderService.get(orderId)
          if (cancelled) return
          if (updated.status === 'paid') {
            setStatus('paid')
            if (interval) clearInterval(interval)
          } else if (updated.status === 'cancelled' || updated.status === 'refunded') {
            setStatus('cancelled')
            if (interval) clearInterval(interval)
          }
        } catch {
          // polling silencioso
        }
      }, 3000)
    }

    async function load() {
      try {
        const order = await orderService.get(orderId)
        if (cancelled) return

        setOrderTotal(order.total_cents)

        if (order.status === 'paid') {
          setStatus('paid')
          return
        }

        if (order.status === 'cancelled' || order.status === 'refunded') {
          setStatus('cancelled')
          return
        }

        setStatus('pending')

        const method = (searchParams.get('method') as 'pix' | 'card') || 'pix'

        if (!order.payment_external_id) {
          const payment = await orderService.pay(orderId, method)
          if (cancelled) return

          if (payment.pix_copy_paste || payment.pix_qr_code) {
            setPixCode(payment.pix_copy_paste || payment.pix_qr_code || null)
          }

          if (payment.payment_url?.startsWith('http') && !payment.payment_url.includes('/checkout/')) {
            window.location.href = payment.payment_url
            return
          }
        }

        await startPolling()
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    load()

    return () => {
      cancelled = true
      if (interval) clearInterval(interval)
    }
  }, [orderId, searchParams])

  if (status === 'loading') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
        <p className="text-text-secondary">Preparando checkout...</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-text-primary font-semibold">Não foi possível carregar o pagamento</p>
        <Link href="/wallet" className="text-brand-primary hover:underline">
          Ir para carteira
        </Link>
      </div>
    )
  }

  if (status === 'cancelled') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="p-4 rounded-full bg-error/15">
          <XCircle className="h-10 w-10 text-error" />
        </div>
        <div>
          <h1 className="text-heading-lg font-bold text-text-primary mb-2">Pedido cancelado</h1>
          <p className="text-text-secondary">Este pedido não está mais disponível para pagamento.</p>
        </div>
        <Link href="/" className="text-brand-primary hover:underline">
          Voltar aos eventos
        </Link>
      </div>
    )
  }

  if (status === 'paid') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-4 text-center">
        <div className="p-4 rounded-full bg-success/15">
          <Wallet className="h-10 w-10 text-success" />
        </div>
        <div>
          <h1 className="text-heading-lg font-bold text-text-primary mb-2">Pagamento confirmado!</h1>
          <p className="text-text-secondary">Seus ingressos estão na carteira.</p>
        </div>
        <button
          onClick={() => router.push('/wallet')}
          className="px-6 py-3 rounded-xl bg-gradient-brand text-white font-semibold"
        >
          Ver ingressos
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-[60vh] max-w-lg mx-auto px-4 py-12">
      <div className="rounded-card border border-border-subtle bg-bg-card p-8">
        <div className="flex items-center gap-3 mb-6">
          <CreditCard className="h-6 w-6 text-brand-primary" />
          <h1 className="text-heading-md font-bold text-text-primary">Finalizar pagamento</h1>
        </div>

        {orderTotal !== null && (
          <p className="text-2xl font-bold text-text-primary mb-6">
            R$ {(orderTotal / 100).toFixed(2)}
          </p>
        )}

        {pixCode ? (
          <div className="space-y-4">
            <p className="text-body-md text-text-secondary">
              Copie o código Pix abaixo ou escaneie o QR no app do seu banco:
            </p>
            <code className="block p-4 rounded-xl bg-bg-elevated text-body-sm text-text-primary break-all border border-border-subtle">
              {pixCode}
            </code>
          </div>
        ) : (
          <p className="text-body-md text-text-secondary mb-4">
            Aguardando confirmação do pagamento. Esta página atualiza automaticamente.
          </p>
        )}

        <div className="mt-8 flex items-center gap-2 text-text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-body-sm">Verificando pagamento...</span>
        </div>
      </div>
    </div>
  )
}
