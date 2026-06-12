'use client'

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import VelvetPassBrand from '@/components/Brand/VelvetPassBrand';
import {
  LogOut,
  ChevronDown,
  UserCircle,
  Search,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getV1NavForRole, V1Role } from '@/lib/v1-contract';

const Header: React.FC = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const overlayMode = isHome && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.push('/');
    setIsProfileOpen(false);
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'Administrador';
      case 'PRODUCER': return 'Produtor';
      case 'CLIENT': return 'Cliente';
      default: return 'Usuário';
    }
  };

  const navLinkClass = overlayMode
    ? 'px-3 py-1.5 text-[13px] font-medium text-white/78 hover:text-white transition-colors rounded-sm hover:bg-white/5'
    : 'px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary transition-colors rounded-sm hover:bg-bg-elevated';
  const navItems = getV1NavForRole(user?.role as V1Role | undefined);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[100] h-16 transition-all duration-[400ms] md:left-1/2 md:right-auto md:w-[calc(100%-2.5rem)] md:max-w-content md:-translate-x-1/2 ${
        overlayMode
          ? 'md:top-5 bg-transparent border-b border-white/10 md:border-x md:border-t md:border-white/10 md:rounded-t-sm'
          : 'bg-bg-primary/92 backdrop-blur-[16px] border-b border-border-subtle'
      }`}
      style={overlayMode ? undefined : { boxShadow: '0 1px 0 rgba(255,255,255,0.05)' }}
    >
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex justify-between items-center h-full">
          <Link href="/" className="flex items-center opacity-95 hover:opacity-100 transition-opacity duration-[400ms]" aria-label="VelvetPass — página inicial">
            <VelvetPassBrand variant="header" height={32} light={overlayMode} />
          </Link>

          <nav className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
            {navItems.map((item) => (
              <Link key={item.screenId} href={item.href} className={navLinkClass}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              aria-label="Buscar eventos"
              className={`p-2 rounded-sm transition-colors ${
                overlayMode
                  ? 'text-white/70 hover:text-white hover:bg-white/10'
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated'
              }`}
            >
              <Search className="h-5 w-5" />
            </Link>

            {user ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    aria-label="Abrir menu do perfil"
                    aria-expanded={isProfileOpen}
                    className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-bg-elevated transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                  >
                    <div className="h-8 w-8 bg-brand-primary rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-semibold">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-text-muted transition-transform hidden sm:block ${
                        isProfileOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isProfileOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-56 bg-bg-card rounded-xl shadow-modal border border-border-subtle py-1.5 z-50">
                        <div className="px-4 py-3 border-b border-border-subtle">
                          <p className="text-sm font-semibold text-text-primary">{user.name}</p>
                          <p className="text-xs text-text-muted mt-0.5">{getRoleLabel(user.role)}</p>
                        </div>
                        <Link
                          href="/profile"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <UserCircle className="h-4 w-4" />
                          <span>Meu Perfil</span>
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-error hover:bg-red-500/10 transition-colors"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Sair</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className={`px-3 py-2 text-[13px] font-medium transition-colors rounded-sm ${
                    overlayMode ? 'text-white/80 hover:text-white' : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Entrar
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-brand-primary text-white rounded-sm font-semibold text-[13px] hover:bg-brand-primary/90 shadow-btn-cta transition-all duration-[400ms] active:scale-[0.97]"
                >
                  Criar conta
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
