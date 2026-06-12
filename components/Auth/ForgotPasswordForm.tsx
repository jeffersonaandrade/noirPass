'use client'

import React, { useState } from 'react';
import Link from 'next/link';
import VelvetPassBrand from '@/components/Brand/VelvetPassBrand';
import { ArrowLeft, CheckCircle, Mail } from 'lucide-react';
import { authService } from '@/services/api';
import { ShimmerButton } from '../ui/shimmer-button';

const ForgotPasswordForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authService.requestPasswordReset(email);
    } catch {
      // Resposta intencionalmente idêntica em caso de falha — não revelar nada.
    } finally {
      // Sempre mostrar sucesso genérico (não expor se o e-mail existe).
      setSubmitted(true);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex mb-10">
          <Link href="/" aria-label="VelvetPass — página inicial">
            <VelvetPassBrand variant="monogram" height={40} />
          </Link>
        </div>

        {submitted ? (
          <div>
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-success/10 border border-success/25">
              <CheckCircle className="h-6 w-6 text-success" />
            </div>
            <h1 className="text-heading-xl font-bold text-text-primary mb-3">Verifique seu e-mail</h1>
            <p className="text-body-md text-text-secondary mb-8">
              Se existir uma conta com este e-mail, você receberá instruções em breve.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-body-md font-medium text-brand-primary hover:text-brand-secondary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para o login
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-heading-xl font-bold text-text-primary mb-1">Recuperar senha</h1>
            <p className="text-body-md text-text-secondary mb-8">
              Informe o e-mail da sua conta e enviaremos instruções para redefinir a senha.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-text-primary placeholder:text-text-muted text-body-md
                      bg-bg-card border border-border-subtle
                      focus:outline-none focus:border-brand-primary/60 focus:ring-2 focus:ring-brand-primary/20
                      transition-all duration-default"
                  />
                </div>
              </div>

              <ShimmerButton
                type="submit"
                disabled={isLoading || !email.trim()}
                className="w-full py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="flex items-center justify-center gap-2">
                  {isLoading ? 'Enviando...' : 'Enviar instruções'}
                </span>
              </ShimmerButton>
            </form>

            <p className="mt-8 text-body-md text-text-secondary">
              Lembrou a senha?{' '}
              <Link href="/login" className="text-brand-primary hover:text-brand-secondary font-medium transition-colors">
                Entrar
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
