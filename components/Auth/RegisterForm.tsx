'use client'

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import VelvetPassBrand from '@/components/Brand/VelvetPassBrand';
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, Calendar, ArrowRight, Star } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ShimmerButton } from '../ui/shimmer-button';
import { RegisterData } from '@/types';

const inputClass =
  'w-full pl-10 pr-4 py-3 rounded-xl text-text-primary placeholder:text-text-muted text-body-md bg-bg-card border border-border-subtle focus:outline-none focus:border-brand-primary/60 focus:ring-2 focus:ring-brand-primary/20 transition-all duration-default';

const labelClass = 'block text-label font-medium text-text-secondary mb-1.5';

const RegisterForm: React.FC = () => {
  const [formData, setFormData] = useState<RegisterData>({
    name: '',
    email: '',
    password: '',
    role: 'CLIENT',
    telefone: '',
    dataNascimento: '',
    cidade: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await register(formData);
      router.push('/');
    } catch (err: unknown) {
      setError((err as Error).message || 'Erro ao criar conta. Verifique os dados e tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex">

      {/* Left panel — visual */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-mesh-hero">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            backgroundSize: '128px',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-secondary/10 via-transparent to-brand-primary/10" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link href="/" aria-label="VelvetPass — página inicial">
            <VelvetPassBrand variant="header" height={44} />
          </Link>

          <div>
            <p className="text-label uppercase tracking-wider text-gold font-semibold mb-4">
              Junte-se a nós
            </p>
            <h2
              className="text-text-primary mb-4"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3vw, 2.75rem)', lineHeight: 1.08, letterSpacing: '0', fontWeight: 600 }}
            >
              Crie sua conta<br />
              <em className="text-gradient-brand not-italic">e viva mais.</em>
            </h2>
            <p className="text-body-lg text-text-secondary max-w-sm mb-8">
              Descubra eventos, compre ingressos e conecte-se com quem curte as mesmas coisas que você.
            </p>

            {/* Social proof */}
            <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-glass border border-border-glass backdrop-blur-sm w-fit">
              <div className="flex -space-x-2">
                {['A', 'B', 'C'].map((l) => (
                  <div key={l} className="h-8 w-8 rounded-full bg-gradient-brand border-2 border-bg-secondary flex items-center justify-center">
                    <span className="text-white text-[10px] font-bold">{l}</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 mb-0.5">
                  {[1,2,3,4,5].map(i => <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-label text-text-secondary">+10.000 usuários ativos</p>
              </div>
            </div>
          </div>

          <p className="text-body-sm text-text-muted">© 2026 VelvetPass. Acesso ao que importa.</p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-start justify-center px-6 py-10 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex mb-8 lg:hidden">
            <Link href="/" aria-label="VelvetPass — página inicial">
              <VelvetPassBrand variant="monogram" height={40} />
            </Link>
          </div>

          <h1 className="text-heading-xl font-bold text-text-primary mb-1">Criar conta</h1>
          <p className="text-body-md text-text-secondary mb-6">
            Já tem uma conta?{' '}
            <Link href="/login" className="text-brand-primary hover:text-brand-secondary font-medium transition-colors">
              Entrar
            </Link>
          </p>

          {error && (
            <div className="mb-5 flex items-start gap-3 px-4 py-3 rounded-xl bg-error/10 border border-error/25 text-error text-body-sm">
              <span>⚠ {error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Name */}
            <div>
              <label htmlFor="name" className={labelClass}>Nome completo</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input id="name" name="name" type="text" autoComplete="name" required value={formData.name} onChange={handleChange} placeholder="Seu nome completo" className={inputClass} />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className={labelClass}>Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} placeholder="seu@email.com" className={inputClass} />
              </div>
            </div>

            {/* Phone + Birth date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="telefone" className={labelClass}>Telefone</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                  <input id="telefone" name="telefone" type="tel" autoComplete="tel" value={formData.telefone ?? ''} onChange={handleChange} placeholder="(11) 99999" className={inputClass} />
                </div>
              </div>
              <div>
                <label htmlFor="dataNascimento" className={labelClass}>Nascimento</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                  <input id="dataNascimento" name="dataNascimento" type="date" value={formData.dataNascimento ?? ''} onChange={handleChange} className={inputClass} />
                </div>
              </div>
            </div>

            {/* City */}
            <div>
              <label htmlFor="cidade" className={labelClass}>Cidade</label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input id="cidade" name="cidade" type="text" autoComplete="address-level2" value={formData.cidade ?? ''} onChange={handleChange} placeholder="Ex: São Paulo, SP" className={inputClass} />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className={labelClass}>Senha</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={formData.password} onChange={handleChange} placeholder="Mínimo 6 caracteres" className={`${inputClass} pr-11`} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Terms */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input id="terms" name="terms" type="checkbox" required className="mt-0.5 h-4 w-4 rounded border-border-default text-brand-primary focus:ring-brand-primary/30 bg-bg-card flex-shrink-0" />
              <span className="text-body-sm text-text-secondary">
                Concordo com os{' '}
                <Link href="/terms" className="text-brand-primary hover:underline">Termos de Uso</Link>
                {' '}e{' '}
                <Link href="/privacy" className="text-brand-primary hover:underline">Política de Privacidade</Link>
              </span>
            </label>

            <ShimmerButton
              type="submit"
              disabled={isLoading}
              className="w-full py-3 mt-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="flex items-center justify-center gap-2">
                {isLoading ? 'Criando conta...' : (
                  <>Criar conta <ArrowRight className="h-4 w-4" /></>
                )}
              </span>
            </ShimmerButton>

          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;
