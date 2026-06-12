'use client'

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ReceiptText, Search, Ticket, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getV1NavForRole, V1Role } from '@/lib/v1-contract';

const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const baseClass =
    'flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-colors duration-default';
  const activeClass = 'text-brand-primary';
  const inactiveClass = 'text-text-muted hover:text-text-secondary';

  const iconByScreen = {
    'client.explore': Search,
    'client.tickets': Ticket,
    'client.orders': ReceiptText,
    'client.profile': User,
    'producer.dashboard': LayoutDashboard,
    'admin.overview': LayoutDashboard,
  };

  const navItems = user
    ? getV1NavForRole(user.role as V1Role).map((item) => ({
        ...item,
        icon: iconByScreen[item.screenId as keyof typeof iconByScreen] || Search,
      }))
    : [
        { href: '/', label: 'Explorar', icon: Search, screenId: 'client.explore' },
        { href: '/login', label: 'Perfil', icon: User, screenId: 'client.profile' },
      ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[90] md:hidden bg-[#0B090D]/96 backdrop-blur-md border-t border-white/10"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-stretch">
        {navItems.map(({ href, label, icon: Icon, screenId }) => {
          const active = isActive(href);
          return (
            <Link
              key={`${screenId}-${href}`}
              href={href}
              className={`${baseClass} ${active ? activeClass : inactiveClass}`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                {active && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-0.5 w-4 rounded-full bg-brand-primary" />
                )}
              </div>
              <span className={`text-[10px] font-medium leading-none ${active ? 'text-brand-primary' : ''}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
