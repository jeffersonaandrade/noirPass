'use client'

import React from 'react'
import Link from 'next/link'

const sections = [
  {
    title: '1. Controlador e contato',
    body: 'O VelvetPass trata dados pessoais em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018). Para exercer seus direitos ou esclarecer dúvidas: contato@velvetpass.com.',
  },
  {
    title: '2. Dados que coletamos',
    body: 'Coletamos nome, e-mail, dados de autenticação, histórico de pedidos, ingressos emitidos, registros de check-in e dados técnicos de acesso (IP, navegador, logs de segurança) necessários à operação da plataforma.',
  },
  {
    title: '3. Finalidades',
    body: 'Utilizamos seus dados para: criar e autenticar conta; processar compras e emitir ingressos; permitir check-in; prestar suporte; cumprir obrigações legais; prevenir fraude; e melhorar a segurança do serviço.',
  },
  {
    title: '4. Base legal',
    body: 'O tratamento pode ocorrer com base na execução de contrato (compra de ingresso), cumprimento de obrigação legal, legítimo interesse (segurança e prevenção à fraude) e, quando aplicável, consentimento.',
  },
  {
    title: '5. Compartilhamento',
    body: 'Compartilhamos dados com produtores do evento (para operação e check-in), provedores de pagamento, infraestrutura (hospedagem/banco de dados) e autoridades quando exigido por lei. Não vendemos seus dados pessoais.',
  },
  {
    title: '6. Retenção',
    body: 'Mantemos dados pelo tempo necessário à prestação do serviço, cumprimento de obrigações legais e resolução de disputas. Registros financeiros e de auditoria podem ser retidos por prazos legais específicos.',
  },
  {
    title: '7. Seus direitos (LGPD)',
    body: 'Você pode solicitar confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação de dados desnecessários, informação sobre compartilhamento e revogação de consentimento, nos termos da LGPD.',
  },
  {
    title: '8. Segurança',
    body: 'Adotamos medidas técnicas e organizacionais para proteger seus dados, incluindo controle de acesso, criptografia em trânsito e segregação de ambientes. Nenhum sistema é 100% seguro; reporte incidentes pelo e-mail de contato.',
  },
  {
    title: '9. Cookies e armazenamento local',
    body: 'Utilizamos token de sessão (localStorage) para autenticação e cookies essenciais de operação. Não utilizamos cookies de publicidade comportamental nesta versão.',
  },
  {
    title: '10. Alterações',
    body: 'Esta política pode ser atualizada. Mudanças relevantes serão refletidas nesta página com nova data de revisão.',
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-bg-primary pb-12">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Legal</p>
        <h1 className="text-heading-xl font-bold text-text-primary mb-2">Política de Privacidade</h1>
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
          Consulte também os{' '}
          <Link href="/terms" className="font-semibold text-brand-primary hover:underline">
            Termos de Uso
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
