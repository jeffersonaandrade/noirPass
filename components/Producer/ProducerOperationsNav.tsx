'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CheckSquare, LayoutDashboard, ReceiptText, Ticket } from 'lucide-react'

const items = [
  { href: '/producer', label: 'Eventos', icon: LayoutDashboard },
  { href: '/producer/sales', label: 'Vendas', icon: ReceiptText },
  { href: '/producer/participants', label: 'Participantes', icon: Ticket },
  { href: '/producer/checkin', label: 'Check-in', icon: CheckSquare },
]

const ProducerOperationsNav = () => {
  const pathname = usePathname()

  return (
    <nav className="mb-6 overflow-x-auto">
      <div className="flex min-w-max gap-2 rounded-sm border border-border-subtle bg-bg-card/70 p-1">
        {items.map((item) => {
          const Icon = item.icon
          const active = item.href === '/producer' ? pathname === '/producer' : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-2 rounded-sm px-3 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-brand-primary text-white'
                  : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default ProducerOperationsNav
