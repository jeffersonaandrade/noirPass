'use client'

import React from 'react';
import Link from 'next/link';
import { Mail, Globe, Share2 } from 'lucide-react';
import VelvetPassBrand from '@/components/Brand/VelvetPassBrand';

const Footer: React.FC = () => {
  return (
    <footer className="relative mt-auto hidden bg-[#0B090B] border-t border-border-subtle overflow-hidden md:block">
      <div className="absolute inset-x-0 bottom-0 h-32 bg-footer-wave pointer-events-none" />

      <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-7">
        <div className="grid grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <VelvetPassBrand variant="stacked" height={64} />
            <p className="text-label-sm uppercase tracking-[0.14em] text-gold/80 mt-3 font-medium">
              Acesso ao que importa
            </p>
            <div className="flex gap-2 mt-5">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="p-2 rounded-lg bg-bg-elevated text-text-muted hover:text-gold hover:bg-bg-card transition-colors"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Redes sociais"
                className="p-2 rounded-lg bg-bg-elevated text-text-muted hover:text-gold hover:bg-bg-card transition-colors"
              >
                <Share2 className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-label uppercase tracking-wider text-text-muted font-semibold mb-4">Explorar</h3>
            <ul className="space-y-2.5">
              <li><Link href="/" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Eventos</Link></li>
              <li><Link href="/about" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Sobre</Link></li>
              <li><Link href="/wallet" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Ingressos</Link></li>
              <li><Link href="/help" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Ajuda</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-label uppercase tracking-wider text-text-muted font-semibold mb-4">Conta</h3>
            <ul className="space-y-2.5">
              <li><Link href="/login" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Entrar</Link></li>
              <li><Link href="/register" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Criar conta</Link></li>
              <li><Link href="/profile" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Minha conta</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-label uppercase tracking-wider text-text-muted font-semibold mb-4">Legal</h3>
            <ul className="space-y-2.5">
              <li><Link href="/privacy" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Privacidade</Link></li>
              <li><Link href="/terms" className="text-body-md text-text-secondary hover:text-brand-primary transition-colors">Termos</Link></li>
              <li className="flex items-center gap-2 text-body-md text-text-secondary">
                <Mail className="h-4 w-4 flex-shrink-0 text-brand-primary/70" />
                <span>contato@velvetpass.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-border-subtle">
          <p className="text-body-sm text-text-muted text-center sm:text-left">
            © 2026 VelvetPass. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
