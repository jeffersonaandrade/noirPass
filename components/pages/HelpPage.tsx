'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, CreditCard, HelpCircle, QrCode, ReceiptText, Wallet } from 'lucide-react'
import { useRouter } from 'next/navigation'

const faqItems = [
  {
    question: 'Onde vejo meus ingressos?',
    answer: 'Acesse Meus ingressos na carteira. Cada card abre o QR Code dedicado do ingresso.',
    href: '/wallet',
    icon: Wallet,
  },
  {
    question: 'Como acompanho um pedido?',
    answer: 'Em Pedidos voce ve status, valor, itens e links para continuar pagamento ou ver ingressos emitidos.',
    href: '/orders',
    icon: ReceiptText,
  },
  {
    question: 'Como funciona o pagamento?',
    answer: 'Pedidos pendentes podem ser concluidos no checkout. Apos confirmacao, os ingressos aparecem na carteira.',
    href: '/orders',
    icon: CreditCard,
  },
  {
    question: 'Como uso o QR Code na entrada?',
    answer: 'Abra o ingresso em /tickets/[codigo] e apresente o QR na portaria. Produtores validam pelo painel de check-in.',
    href: '/wallet',
    icon: QrCode,
  },
]

const HelpPage = () => {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-bg-primary pb-10">
      <div className="max-w-content mx-auto px-4 sm:px-6 py-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </button>

        <div className="mb-8">
          <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Suporte</p>
          <h1 className="text-heading-xl font-bold text-text-primary">Central de ajuda</h1>
          <p className="mt-2 max-w-2xl text-body-md text-text-secondary">
            Respostas rapidas sobre compra, pagamento, ingressos e check-in no VelvetPass.
          </p>
        </div>

        <div className="space-y-4">
          {faqItems.map((item) => (
            <article key={item.question} className="rounded-card border border-border-subtle bg-bg-card p-5">
              <div className="flex items-start gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
                  <item.icon className="h-5 w-5 text-gold" />
                </div>
                <div className="flex-1">
                  <h2 className="text-body-lg font-semibold text-text-primary">{item.question}</h2>
                  <p className="mt-2 text-body-sm text-text-secondary">{item.answer}</p>
                  <Link href={item.href} className="mt-3 inline-flex text-sm font-semibold text-brand-primary hover:underline">
                    Ir para {item.href === '/wallet' ? 'carteira' : 'pedidos'}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        <section className="mt-8 rounded-card border border-border-subtle bg-bg-card p-5">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <div>
              <h2 className="text-body-lg font-semibold text-text-primary">Ainda precisa de ajuda?</h2>
              <p className="mt-1 text-body-sm text-text-secondary">
                Envie um e-mail para contato@velvetpass.com com o numero do pedido ou codigo do ingresso.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/orders" className="rounded-sm border border-border-subtle px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated">
                  Meus pedidos
                </Link>
                <Link href="/wallet" className="rounded-sm border border-border-subtle px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated">
                  Meus ingressos
                </Link>
                <Link href="/profile" className="rounded-sm border border-border-subtle px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated">
                  Meu perfil
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default HelpPage
