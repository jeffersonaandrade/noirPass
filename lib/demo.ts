/** Contas demo no login — só quando NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true (dev/staging). */
export const isDemoLoginEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true'

export const DEMO_LOGIN_ACCOUNTS = [
  { label: 'Admin', email: 'admin@eventapp.com', password: 'admin123' },
  { label: 'Produtor', email: 'producer@eventapp.com', password: 'producer123' },
  { label: 'Cliente', email: 'client@eventapp.com', password: 'client123' },
] as const
