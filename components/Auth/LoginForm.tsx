'use client'

import React, { useState } from 'react';
import Link from 'next/link';
import VelvetPassBrand from '@/components/Brand/VelvetPassBrand';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ShimmerButton } from '../ui/shimmer-button';
import { DEMO_LOGIN_ACCOUNTS, isDemoLoginEnabled } from '@/lib/demo';

const LoginForm: React.FC = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await login(formData.email, formData.password);
      router.push('/');
    } catch (err: unknown) {
      setError((err as Error).message || 'Email ou senha incorretos. Verifique suas credenciais.')
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex">

      {/* Left panel — visual */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-mesh-hero">
        {/* Grain overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            backgroundSize: '128px',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/10 via-transparent to-brand-secondary/10" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link href="/" aria-label="VelvetPass — página inicial">
            <VelvetPassBrand variant="header" height={44} />
          </Link>

          <div>
            <p className="text-label uppercase tracking-wider text-brand-primary font-semibold mb-4">
              Bem-vindo de volta
            </p>
            <h2
              className="text-text-primary mb-4"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3vw, 2.75rem)', lineHeight: 1.08, letterSpacing: '0', fontWeight: 600 }}
            >
              Seu próximo evento<br />
              <em className="text-gradient-brand not-italic">está te esperando.</em>
            </h2>
            <p className="text-body-lg text-text-secondary max-w-sm">
              Entre na sua conta para descobrir eventos, gerenciar ingressos e muito mais.
            </p>
          </div>

          <p className="text-body-sm text-text-muted">
            © 2026 VelvetPass. Acesso ao que importa.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex mb-10 lg:hidden">
            <Link href="/" aria-label="VelvetPass — página inicial">
              <VelvetPassBrand variant="monogram" height={40} />
            </Link>
          </div>

          <h1 className="text-heading-xl font-bold text-text-primary mb-1">Entrar</h1>
          <p className="text-body-md text-text-secondary mb-8">
            Novo por aqui?{' '}
            <Link href="/register" className="text-brand-primary hover:text-brand-secondary font-medium transition-colors">
              Criar uma conta
            </Link>
          </p>

          {error && (
            <div className="mb-5 flex items-start gap-3 px-4 py-3 rounded-xl bg-error/10 border border-error/25 text-error text-body-sm">
              <span className="mt-0.5 h-4 w-4 flex-shrink-0">⚠</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-label font-medium text-text-secondary mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="seu@email.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-text-primary placeholder:text-text-muted text-body-md
                    bg-bg-card border border-border-subtle
                    focus:outline-none focus:border-brand-primary/60 focus:ring-2 focus:ring-brand-primary/20
                    transition-all duration-default"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-label font-medium text-text-secondary">
                  Senha
                </label>
                <Link href="/forgot-password" className="text-label text-brand-primary hover:text-brand-secondary transition-colors">
                  Esqueceu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Sua senha"
                  className="w-full pl-10 pr-11 py-3 rounded-xl text-text-primary placeholder:text-text-muted text-body-md
                    bg-bg-card border border-border-subtle
                    focus:outline-none focus:border-brand-primary/60 focus:ring-2 focus:ring-brand-primary/20
                    transition-all duration-default"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <ShimmerButton
              type="submit"
              disabled={isLoading}
              className="w-full py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="flex items-center justify-center gap-2">
                {isLoading ? 'Entrando...' : (
                  <>
                    Entrar
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </span>
            </ShimmerButton>
          </form>

          {isDemoLoginEnabled && (
            <div className="mt-8">
              <div className="relative flex items-center gap-3 mb-4">
                <div className="flex-1 h-px bg-border-subtle" />
                <span className="text-label text-text-muted whitespace-nowrap">Contas de demonstração (dev)</span>
                <div className="flex-1 h-px bg-border-subtle" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_LOGIN_ACCOUNTS.map(({ label, email, password }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setFormData({ email, password })}
                    className="py-2.5 px-3 rounded-xl text-label font-medium text-text-secondary
                      bg-bg-elevated border border-border-subtle
                      hover:border-border-default hover:text-text-primary
                      transition-all duration-default"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default LoginForm;
