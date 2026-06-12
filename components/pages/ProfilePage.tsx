'use client'

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useNotifications } from '@/contexts/NotificationContext';
import {
  User,
  Mail,
  Calendar,
  Edit3,
  Check,
  X,
  MapPin,
  LogOut,
  Shield,
  Phone,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BlurFade } from '@/components/ui/blur-fade';
import { MagicCard } from '@/components/ui/magic-card';
import { ShimmerButton } from '@/components/ui/shimmer-button';
import { formatPhone } from '@/utils/formatPhone';

type Tab = 'profile' | 'settings';

const parseLocalDate = (dateStr: string): Date => {
  const parts = dateStr.split('T')[0].split('-').map(Number);
  if (parts.length !== 3) return new Date(dateStr);
  return new Date(parts[0], parts[1] - 1, parts[2]); // ano, mês (0-indexed), dia
};

const formatBirthDate = (dateStr?: string) => {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
};

const getAge = (dateStr?: string) => {
  if (!dateStr) return null;
  const birth = parseLocalDate(dateStr);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 ? age : null;
};

const ProfilePage: React.FC = () => {
  const { user, logout, updateUser, refreshUser } = useAuth();
  const { addNotification } = useNotifications();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedUser, setEditedUser] = useState({
    name: user?.name || '',
    email: user?.email || '',
    telefone: user?.telefone || '',
    dataNascimento: user?.data_nascimento ? user.data_nascimento.split('T')[0] : '',
    cidade: user?.cidade || '',
  });

  useEffect(() => {
    if (user?.id) refreshUser();
  }, [user?.id, refreshUser]);

  useEffect(() => {
    if (user && !isEditing) {
      setEditedUser({
        name: user.name || '',
        email: user.email || '',
        telefone: user.telefone || '',
        dataNascimento: user.data_nascimento ? user.data_nascimento.split('T')[0] : '',
        cidade: user.cidade || '',
      });
    }
  }, [user, isEditing]);

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrador';
      case 'PRODUCER':
        return 'Produtor';
      case 'CLIENT':
        return 'Cliente';
      default:
        return 'Usuário';
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateUser({
        name: editedUser.name,
        email: editedUser.email,
        telefone: editedUser.telefone || undefined,
        dataNascimento: editedUser.dataNascimento || undefined,
        cidade: editedUser.cidade || undefined,
      });
      setIsEditing(false);
      addNotification({
        title: 'Perfil atualizado',
        message: 'Suas informações foram salvas com sucesso.',
        type: 'success',
      });
    } catch (err: unknown) {
      addNotification({
        title: 'Erro ao salvar',
        message: err instanceof Error ? err.message : 'Não foi possível atualizar o perfil. Tente novamente.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedUser({
      name: user?.name || '',
      email: user?.email || '',
      telefone: user?.telefone || '',
      dataNascimento: user?.data_nascimento ? user.data_nascimento.split('T')[0] : '',
      cidade: user?.cidade || '',
    });
    setIsEditing(false);
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <BlurFade>
          <div className="text-center max-w-md">
            <div className="inline-flex p-4 rounded-full bg-bg-card mb-6">
              <Shield className="h-12 w-12 text-text-muted" />
            </div>
            <h2 className="text-heading-xl font-bold text-text-primary mb-4">
              Acesso Negado
            </h2>
            <p className="text-body-md text-text-secondary mb-8">
              Você precisa estar logado para acessar seu perfil.
            </p>
            <ShimmerButton
              onClick={() => router.push('/login')}
              className="rounded-full px-6 py-3"
            >
              Fazer Login
            </ShimmerButton>
          </div>
        </BlurFade>
      </div>
    );
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: 'profile', label: 'Perfil' },
    { value: 'settings', label: 'Configurações' },
  ];

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <div className="relative py-16 sm:py-20 bg-bg-secondary overflow-hidden">
        <div className="absolute inset-0 bg-gradient-section opacity-50" />
        <div className="absolute top-10 right-10 w-64 h-64 bg-brand-primary/10 rounded-full blur-3xl" />
        <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <BlurFade delay={0.1}>
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="relative">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-24 w-24 md:h-32 md:w-32 rounded-full object-cover shadow-btn-cta ring-4 ring-bg-card"
                  />
                ) : (
                  <div className="h-24 w-24 md:h-32 md:w-32 bg-gradient-brand rounded-full flex items-center justify-center shadow-btn-cta ring-4 ring-bg-card">
                    <span className="text-4xl md:text-5xl font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-heading-xl md:text-display-lg font-bold text-text-primary mb-2">
                  {user.name}
                  {getAge(user.data_nascimento) != null && (
                    <span className="font-normal text-text-secondary ml-2">
                      - {getAge(user.data_nascimento)} anos
                    </span>
                  )}
                </h1>
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <span className="px-4 py-2 rounded-full bg-bg-card border border-border-subtle text-body-md font-medium text-text-secondary">
                    {getRoleLabel(user.role)}
                  </span>
                  <span className="text-body-md text-text-muted">
                    Membro desde{' '}
                    {new Date(user.created_at).toLocaleDateString('pt-BR', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>
          </BlurFade>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-16 z-30 border-b border-border-subtle bg-bg-primary/95 backdrop-blur-md">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide py-1">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`px-6 py-3 text-body-md font-medium rounded-t-xl whitespace-nowrap transition-all ${
                  activeTab === tab.value
                    ? 'bg-bg-card text-text-primary border-b-2 border-brand-primary -mb-px'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-8">
            {/* Informações de Contato */}
            <BlurFade delay={0.15} inView>
              <MagicCard
                gradientFrom="#3b82f6"
                gradientTo="#22C55E"
                gradientOpacity={0.06}
                gradientSize={100}
                className="bg-bg-card border border-border-subtle rounded-card p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-heading-md font-semibold text-text-primary">
                    Informações de Contato
                  </h2>
                  {!isEditing ? (
                    <button
                      onClick={() => {
                        setEditedUser({
                          name: user.name || '',
                          email: user.email || '',
                          telefone: user.telefone || '',
                          dataNascimento: user.data_nascimento ? user.data_nascimento.split('T')[0] : '',
                          cidade: user.cidade || '',
                        });
                        setIsEditing(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 text-body-md font-medium text-text-secondary hover:text-text-primary hover:bg-bg-elevated rounded-xl transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                      Editar
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleCancel}
                        className="flex items-center gap-2 px-4 py-2.5 text-body-md font-medium text-text-secondary hover:bg-bg-elevated rounded-xl transition-colors"
                      >
                        <X className="h-4 w-4" />
                        Cancelar
                      </button>
                      <ShimmerButton
                        onClick={handleSave}
                        disabled={saving}
                        className="rounded-full px-5 py-2.5 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <>
                            <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Salvando...
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4" />
                            Salvar
                          </>
                        )}
                      </ShimmerButton>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-body-sm font-medium text-text-muted mb-1.5">Nome</label>
                      <input
                        type="text"
                        value={editedUser.name}
                        onChange={(e) => setEditedUser({ ...editedUser, name: e.target.value })}
                        className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
                        placeholder="Seu nome"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm font-medium text-text-muted mb-1.5">Email</label>
                      <input
                        type="email"
                        value={editedUser.email}
                        onChange={(e) => setEditedUser({ ...editedUser, email: e.target.value })}
                        className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
                        placeholder="seu@email.com"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm font-medium text-text-muted mb-1.5">Telefone</label>
                      <input
                        type="tel"
                        value={editedUser.telefone}
                        onChange={(e) => setEditedUser({ ...editedUser, telefone: e.target.value })}
                        className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                    <div>
                      <label className="block text-body-sm font-medium text-text-muted mb-1.5">Data de nascimento</label>
                      <input
                        type="date"
                        value={editedUser.dataNascimento}
                        onChange={(e) => setEditedUser({ ...editedUser, dataNascimento: e.target.value })}
                        className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-body-sm font-medium text-text-muted mb-1.5">Cidade</label>
                      <input
                        type="text"
                        value={editedUser.cidade}
                        onChange={(e) => setEditedUser({ ...editedUser, cidade: e.target.value })}
                        className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
                        placeholder="Ex: Salvador, BA"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <User className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm text-text-muted">Nome</p>
                        <p className="text-body-md font-medium text-text-primary truncate">{user.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <Mail className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm text-text-muted">Email</p>
                        <p className="text-body-md font-medium text-text-primary truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <Phone className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm text-text-muted">Telefone</p>
                        <p className="text-body-md font-medium text-text-primary">
                          {formatPhone(user.telefone)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <Calendar className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm text-text-muted">Data de nascimento</p>
                        <p className="text-body-md font-medium text-text-primary">
                          {user.data_nascimento ? formatBirthDate(user.data_nascimento) : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <MapPin className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm text-text-muted">Cidade</p>
                        <p className="text-body-md font-medium text-text-primary">{user.cidade || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                      <div className="p-2.5 rounded-xl bg-bg-card shrink-0">
                        <Shield className="h-5 w-5 text-brand-primary" />
                      </div>
                      <div>
                        <p className="text-body-sm text-text-muted">Tipo de Conta</p>
                        <p className="text-body-md font-medium text-text-primary">{getRoleLabel(user.role)}</p>
                      </div>
                    </div>
                  </div>
                )}
              </MagicCard>
            </BlurFade>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            <BlurFade delay={0.1} inView>
              <MagicCard
                gradientFrom="#FF3366"
                gradientTo="#ec4899"
                gradientOpacity={0.06}
                gradientSize={100}
                className="bg-bg-card border border-border-subtle rounded-card p-6"
              >
                <h2 className="text-heading-md font-semibold text-text-primary mb-6">
                  Preferências
                </h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                    <div>
                      <p className="font-medium text-text-primary">Notificações por Email</p>
                      <p className="text-body-sm text-text-muted">
                        Receba atualizações sobre eventos
                      </p>
                    </div>
                    <span className="px-4 py-2 rounded-full bg-success/15 text-success text-body-sm font-medium">
                      Ativado
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                    <div>
                      <p className="font-medium text-text-primary">Modo Escuro</p>
                      <p className="text-body-sm text-text-muted">
                        Tema atual: {isDark ? 'Escuro' : 'Claro'}
                      </p>
                    </div>
                    <button
                      onClick={toggleTheme}
                      className="px-4 py-2 rounded-xl bg-bg-card border border-border-subtle text-body-md font-medium text-text-secondary hover:bg-bg-card hover:text-brand-primary transition-colors"
                    >
                      Alternar
                    </button>
                  </div>
                </div>
              </MagicCard>
            </BlurFade>

            <BlurFade delay={0.15} inView>
              <MagicCard
                gradientFrom="#EF4444"
                gradientTo="#F59E0B"
                gradientOpacity={0.05}
                gradientSize={80}
                className="bg-bg-card border border-border-subtle rounded-card p-6"
              >
                <h2 className="text-heading-md font-semibold text-text-primary mb-6">Conta</h2>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2.5 text-error hover:bg-error/10 rounded-xl transition-colors font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  Sair da Conta
                </button>
              </MagicCard>
            </BlurFade>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
