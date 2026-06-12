'use client'

import React from 'react'
import Link from 'next/link'

const sections = [
  {
    title: '1. Aceitação',
    body: 'Ao acessar ou utilizar o VelvetPass, você declara ter lido e concordado com estes Termos de Uso. Se não concordar, não utilize a plataforma.',
  },
  {
    title: '2. Serviço',
    body: 'O VelvetPass é uma plataforma de intermediação para descoberta, compra e gestão de ingressos para eventos. A organização e execução do evento são de responsabilidade do produtor.',
  },
  {
    title: '3. Conta e elegibilidade',
    body: 'Você deve fornecer informações verdadeiras e manter suas credenciais em sigilo. Contas podem ser suspensas em caso de fraude, uso abusivo ou violação destes termos.',
  },
  {
    title: '4. Compra de ingressos',
    body: 'O preço, lotes e disponibilidade são definidos pelo produtor. A confirmação da compra ocorre após pagamento aprovado ou confirmação de pedido gratuito. O ingresso digital (QR Code) é a prova de acesso, salvo regras específicas do evento.',
  },
  {
    title: '5. Pagamentos',
    body: 'Pagamentos são processados por provedores terceiros (ex.: Stripe, Mercado Pago). O VelvetPass não armazena dados completos de cartão. Taxas, impostos e valores finais são exibidos antes da confirmação.',
  },
  {
    title: '6. Cancelamento e reembolso',
    body: 'Pedidos pendentes podem expirar conforme regras do checkout. Reembolsos seguem a política do evento, do produtor e da legislação aplicável (incluindo o CDC quando couber). Solicitações devem ser feitas pelos canais oficiais de suporte.',
  },
  {
    title: '7. Ingressos e check-in',
    body: 'Ingressos são, em regra, pessoais e intransferíveis, salvo autorização expressa do produtor. O QR Code só pode ser utilizado uma vez para check-in. Tentativas de fraude ou duplicidade podem resultar em cancelamento do ingresso.',
  },
  {
    title: '8. Produtores',
    body: 'Produtores são responsáveis por informações do evento, cumprimento de obrigações legais, segurança do público e política comercial aplicável. O VelvetPass pode moderar, suspender ou remover eventos que violem a lei ou estes termos.',
  },
  {
    title: '9. Limitação de responsabilidade',
    body: 'O VelvetPass não garante a realização do evento nem a qualidade da experiência oferecida pelo produtor. Na extensão permitida pela lei, não respondemos por lucros cessantes ou danos indiretos decorrentes do uso da plataforma.',
  },
  {
    title: '10. Alterações e contato',
    body: 'Estes termos podem ser atualizados. A versão vigente estará sempre nesta página. Dúvidas: contato@velvetpass.com.',
  },
]

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-bg-primary pb-12">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Legal</p>
        <h1 className="text-heading-xl font-bold text-text-primary mb-2">Termos de Uso</h1>
        <p className="text-body-sm text-text-muted mb-8">Última atualização: maio de 2026</p>

        <div className="space-y-6 rounded-card border border-border-subtle bg-bg-card p-6 sm:p-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-heading-sm font-semibold text-text-primary mb-2">{section.title}</h2>
              <p className="text-body-md text-text-secondary leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>

        <p className="mt-8 text-body-sm text-text-muted">
          Consulte também a{' '}
          <Link href="/privacy" className="font-semibold text-brand-primary hover:underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
