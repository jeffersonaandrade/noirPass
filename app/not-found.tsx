import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary px-4">
      <div className="text-center max-w-md">
        <div className="text-8xl font-bold text-brand-primary mb-4 opacity-20">404</div>
        <h1 className="text-heading-xl font-bold text-text-primary mb-3">Página não encontrada</h1>
        <p className="text-body-md text-text-secondary mb-8">
          A página que você procura não existe ou foi removida.
        </p>
        <Link
          href="/"
          className="px-8 py-3 bg-gradient-brand text-white rounded-full font-semibold hover:brightness-110 shadow-btn-cta transition-all inline-block"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  )
}
