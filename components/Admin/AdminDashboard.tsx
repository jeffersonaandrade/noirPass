'use client'

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Clock, 
  TrendingUp,
  Eye,
  Edit3,
  Trash2,
  Shield,
  BarChart3,
  UserCheck,
  Filter,
  Search,
  ReceiptText,
  Ticket,
  CreditCard,
  QrCode,
} from 'lucide-react';
import { User } from '@/types';
import { BlurFade } from '../ui/blur-fade';
import { MagicCard } from '../ui/magic-card';
import { ShimmerButton } from '../ui/shimmer-button';
import { NumberTicker } from '../ui/number-ticker';
import { formatEventDate } from '@/utils/formatDate';
import { useNotifications } from '@/contexts/NotificationContext';
import { useEvents } from '@/hooks/useEvents';
import { userService } from '@/services/api';
import { getApiErrorMessage } from '@/lib/get-api-error-message';
import AdminOperationsPanel, { AdminOperationsView } from './AdminOperationsPanel';

type AdminTab = 'analytics' | 'events' | 'users' | AdminOperationsView;

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [deletingUsers, setDeletingUsers] = useState<Set<string>>(new Set());
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const { addNotification } = useNotifications();
  const { events, loading: eventsLoading, approveEvent, rejectEvent } = useEvents();

  useEffect(() => {
    const loadUsers = async () => {
      setUsersLoading(true);
      try {
        const response = await userService.getUsers();
        setUsers(response.users || []);
      } catch (error) {
        addNotification({
          title: 'Erro ao carregar usuários',
          message: getApiErrorMessage(error, 'Erro ao carregar usuários'),
          type: 'error',
        });
      } finally {
        setUsersLoading(false);
      }
    };

    loadUsers();
  }, [addNotification]);

  const handleApproveEvent = async (eventId: string) => {
    try {
      await approveEvent(eventId);
      addNotification({
        title: 'Evento aprovado',
        message: 'O evento foi aprovado e está disponível no feed',
        type: 'success'
      });
    } catch (error: unknown) {
      addNotification({
        title: 'Erro ao aprovar evento',
        message: getApiErrorMessage(error, 'Ocorreu um erro ao aprovar o evento'),
        type: 'error'
      });
    }
  };

  const handleRejectEvent = async (eventId: string) => {
    try {
      await rejectEvent(eventId);
      addNotification({
        title: 'Evento rejeitado',
        message: 'O evento foi rejeitado e não será exibido',
        type: 'success'
      });
    } catch (error: unknown) {
      addNotification({
        title: 'Erro ao rejeitar evento',
        message: getApiErrorMessage(error, 'Ocorreu um erro ao rejeitar o evento'),
        type: 'error'
      });
    }
  };

  const handleEditUser = (user: User) => {
    // Aqui você pode abrir um modal de edição ou navegar para uma página de edição
    addNotification({
      title: 'Editar usuário',
      message: `Editando usuário ${user.name}`,
      type: 'info'
    });
  };

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    setDeletingUsers(prev => new Set(prev).add(userToDelete.id));
    
    try {
      await userService.deleteUser(userToDelete.id);
      
      setUsers(prev => prev.filter(user => user.id !== userToDelete.id));
      
      addNotification({
        title: 'Usuário excluído',
        message: `O usuário ${userToDelete.name} foi excluído com sucesso`,
        type: 'success'
      });
    } catch (error: unknown) {
      addNotification({
        title: 'Erro ao excluir usuário',
        message: getApiErrorMessage(error, 'Ocorreu um erro ao excluir o usuário'),
        type: 'error'
      });
    } finally {
      setDeletingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userToDelete.id);
        return newSet;
      });
      setUserToDelete(null);
    }
  };

  const handlePromoteToProducer = async (user: User) => {
    if (user.role !== 'CLIENT') return
    try {
      const updated = await userService.updateUserRole(user.id, 'PRODUCER')
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: updated.role } : u)))
      addNotification({
        title: 'Produtor promovido',
        message: `${user.name} agora é produtor`,
        type: 'success',
      })
    } catch (error: unknown) {
      addNotification({
        title: 'Erro ao promover',
        message: getApiErrorMessage(error, 'Não foi possível promover o usuário'),
        type: 'error',
      })
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'Aprovado';
      case 'REJECTED':
        return 'Rejeitado';
      case 'PENDING':
        return 'Aguardando aprovação';
      default:
        return 'Desconhecido';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'Administrador';
      case 'PRODUCER': return 'Produtor';
      case 'CLIENT': return 'Cliente';
      default: return 'Usuário';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'PRODUCER': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'CLIENT': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const stats = {
    totalEvents: events.length,
    pendingEvents: events.filter((e) => e.status === 'PENDING').length,
    approvedEvents: events.filter((e) => e.status === 'APPROVED').length,
    totalUsers: users.length,
    producers: users.filter((u: User) => u.role === 'PRODUCER').length,
    clients: users.filter((u: User) => u.role === 'CLIENT').length,
    totalAttendees: events.reduce((sum, e) => sum + (e.attendees?.length || 0), 0),
  };

  const tabs: Array<{
    id: AdminTab
    label: string
    icon: React.ComponentType<{ className?: string }>
    badge?: number
  }> = [
    { id: 'analytics', label: 'Visao geral', icon: BarChart3 },
    { id: 'events', label: 'Eventos', icon: Calendar, badge: stats.pendingEvents },
    { id: 'orders', label: 'Pedidos', icon: ReceiptText },
    { id: 'tickets', label: 'Tickets', icon: Ticket },
    { id: 'payments', label: 'Pagamentos', icon: CreditCard },
    { id: 'users', label: 'Usuarios', icon: Users, badge: stats.totalUsers },
    { id: 'checkins', label: 'Check-ins', icon: QrCode },
  ];

  if (eventsLoading || usersLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Header */}
        <BlurFade delay={0.1} duration={0.4}>
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl shadow-lg mb-6">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-4">
            Dashboard Administrativo
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Gerencie eventos, usuários e monitore a plataforma com ferramentas avançadas
          </p>
        </div>
        </BlurFade>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {[
            { label: 'Total de Eventos', value: stats.totalEvents, icon: Calendar, iconBg: 'from-blue-500 to-blue-600', gradientFrom: '#3b82f6', gradientTo: '#06b6d4', sub: '+12% este mês', subColor: 'text-green-600 dark:text-green-400', delay: 0.1 },
            { label: 'Aguardando Aprovação', value: stats.pendingEvents, icon: Clock, iconBg: 'from-yellow-500 to-yellow-600', gradientFrom: '#eab308', gradientTo: '#f97316', sub: 'Requer atenção', subColor: 'text-yellow-600 dark:text-yellow-400', delay: 0.15 },
            { label: 'Total de Usuários', value: stats.totalUsers, icon: Users, iconBg: 'from-purple-500 to-purple-600', gradientFrom: '#a855f7', gradientTo: '#ec4899', sub: `${users.filter(u => u.isActive).length} ativos`, subColor: 'text-purple-600 dark:text-purple-400', delay: 0.2 },
            { label: 'Total Participantes', value: stats.totalAttendees, icon: TrendingUp, iconBg: 'from-green-500 to-green-600', gradientFrom: '#22c55e', gradientTo: '#14b8a6', sub: 'Engajamento alto', subColor: 'text-green-600 dark:text-green-400', delay: 0.25 },
          ].map((stat) => (
            <BlurFade key={stat.label} delay={stat.delay} inView inViewMargin="-20px">
              <MagicCard gradientOpacity={0.08} gradientSize={100} gradientFrom={stat.gradientFrom} gradientTo={stat.gradientTo} className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">{stat.label}</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        <NumberTicker value={stat.value} delay={stat.delay} />
                      </p>
                      <p className={`text-xs mt-1 flex items-center ${stat.subColor}`}>
                        <stat.icon className="h-3 w-3 mr-1" />
                        {stat.sub}
                      </p>
                    </div>
                    <div className={`p-3 bg-gradient-to-br ${stat.iconBg} rounded-xl shadow-md`}>
                      <stat.icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </div>
              </MagicCard>
            </BlurFade>
          ))}
        </div>

        {/* Navigation Tabs */}
        <BlurFade delay={0.2} inView>
        <div className="mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-2 overflow-x-auto">
            <nav className="flex gap-2 min-w-max">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-3 px-5 py-3 rounded-xl font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                    {!!tab.badge && tab.badge > 0 && (
                      <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
        </BlurFade>

        {/* Events Tab */}
        {activeTab === 'events' && (
          <BlurFade delay={0.05} inView>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                    <Calendar className="h-6 w-6 mr-3 text-blue-600" />
                    Gerenciar Eventos
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Aprove, rejeite e monitore todos os eventos da plataforma
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar eventos..."
                      className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <ShimmerButton background="rgb(59 130 246)" className="flex items-center gap-2 px-4 py-2">
                    <Filter className="h-4 w-4" />
                    <span>Filtros</span>
                  </ShimmerButton>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {events.map((event, index) => (
                  <BlurFade key={event.id} delay={index * 0.03} inView inViewMargin="-30px">
                  <MagicCard key={event.id} gradientOpacity={0.06} gradientSize={80} className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="relative">
                      <img
                        src={event.image}
                        alt={event.title}
                        className="h-48 w-full object-cover"
                      />
                      <div className="absolute top-4 right-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(event.status)}`}>
                          {getStatusLabel(event.status)}
                        </span>
                      </div>
                      <div className="absolute top-4 left-4">
                        {getStatusIcon(event.status)}
                      </div>
                    </div>
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-3">
                        {event.description}
                      </p>
                      
                      <div className="space-y-2 mb-6">
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Calendar className="h-4 w-4 mr-2" />
                          <span>{formatEventDate(event.date, event.time)}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Users className="h-4 w-4 mr-2" />
                          <span>{event.location}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <UserCheck className="h-4 w-4 mr-2" />
                          <span>por {event.producer?.name || 'Produtor'}</span>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        {event.status === 'PENDING' && (
                          <>
                            <ShimmerButton
                              data-testid={`approve-event-${event.id}`}
                              onClick={() => handleApproveEvent(event.id)}
                              background="rgb(34 197 94)"
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3"
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span className="font-semibold">Aprovar</span>
                            </ShimmerButton>
                            <ShimmerButton
                              data-testid={`reject-event-${event.id}`}
                              onClick={() => handleRejectEvent(event.id)}
                              background="rgb(239 68 68)"
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-3"
                            >
                              <XCircle className="h-4 w-4" />
                              <span className="font-semibold">Rejeitar</span>
                            </ShimmerButton>
                          </>
                        )}
                        <button className="flex items-center justify-center px-4 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200">
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </MagicCard>
                  </BlurFade>
                ))}
              </div>
            </div>
        </div>
        </BlurFade>
      )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <BlurFade delay={0.05} inView>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                    <Users className="h-6 w-6 mr-3 text-purple-600" />
                    Gerenciar Usuários
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    Visualize, edite e gerencie todos os usuários da plataforma
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar usuários..."
                      className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>
                  <ShimmerButton background="rgb(168 85 247)" className="flex items-center gap-2 px-4 py-2">
                    <Filter className="h-4 w-4" />
                    <span>Filtros</span>
                  </ShimmerButton>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {users.map((user, index) => (
                  <BlurFade key={user.id} delay={index * 0.03} inView inViewMargin="-30px">
                  <MagicCard gradientOpacity={0.06} gradientSize={80} gradientFrom="#a855f7" gradientTo="#ec4899" className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="p-6">
                      {/* Avatar Section */}
                      <div className="flex flex-col items-center mb-6">
                        <div className="relative">
                          <div className="h-20 w-20 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                            <span className="text-white font-bold text-2xl">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white dark:border-gray-800 ${
                            user.isActive ? 'bg-green-500' : 'bg-red-500'
                          }`}></div>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-4 text-center">
                          {user.name}
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm text-center mt-1">
                          {user.email}
                        </p>
                      </div>
                      
                      {/* User Info */}
                      <div className="space-y-3 mb-6">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500 dark:text-gray-400">Função</span>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getRoleColor(user.role)}`}>
                            {getRoleLabel(user.role)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500 dark:text-gray-400">Membro desde</span>
                          <span className="text-sm text-gray-900 dark:text-white">
                            {new Date(user.created_at).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex flex-col gap-2">
                        {user.role === 'CLIENT' && (
                          <ShimmerButton
                            onClick={() => handlePromoteToProducer(user)}
                            background="rgb(34 197 94)"
                            className="w-full flex items-center justify-center gap-2 px-4 py-3"
                          >
                            <UserCheck className="h-4 w-4" />
                            <span className="font-semibold">Promover a produtor</span>
                          </ShimmerButton>
                        )}
                        <div className="flex space-x-2">
                        <ShimmerButton
                          onClick={() => handleEditUser(user)}
                          background="rgb(59 130 246)"
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-3"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span className="font-semibold">Editar</span>
                        </ShimmerButton>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          disabled={deletingUsers.has(user.id)}
                          className="flex items-center justify-center px-4 py-3 border-2 border-red-300 dark:border-red-600 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingUsers.has(user.id) ? (
                            <div className="h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                        </div>
                      </div>
                    </div>
                  </MagicCard>
                  </BlurFade>
                ))}
              </div>
            </div>
        </div>
        </BlurFade>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <BlurFade delay={0.1} inView>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MagicCard gradientOpacity={0.06} gradientSize={80} gradientFrom="#a855f7" gradientTo="#ec4899" className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Estatísticas de Usuários
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Produtores</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.producers} /></span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Clientes</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.clients} /></span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.totalUsers} /></span>
              </div>
            </div>
          </div>
          </MagicCard>

          <MagicCard gradientOpacity={0.06} gradientSize={80} gradientFrom="#3b82f6" gradientTo="#06b6d4" className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Estatísticas de Eventos
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Aprovados</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.approvedEvents} /></span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Pendentes</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.pendingEvents} /></span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total</span>
                <span className="font-semibold text-gray-900 dark:text-white"><NumberTicker value={stats.totalEvents} /></span>
              </div>
            </div>
          </div>
          </MagicCard>
        </div>
        </BlurFade>
      )}

      {(['orders', 'tickets', 'payments', 'checkins'] as AdminOperationsView[]).includes(activeTab as AdminOperationsView) && (
        <BlurFade delay={0.05} inView>
          <AdminOperationsPanel view={activeTab as AdminOperationsView} />
        </BlurFade>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {userToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-xl">
                <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Excluir Usuário
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Esta ação não pode ser desfeita
                </p>
              </div>
            </div>
            
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Tem certeza que deseja excluir o usuário <strong>{userToDelete.name}</strong>? 
              Todos os dados relacionados a este usuário serão permanentemente removidos.
            </p>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDeleteUser}
                disabled={deletingUsers.has(userToDelete.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {deletingUsers.has(userToDelete.id) && (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                )}
                <span>Excluir</span>
              </button>
            </div>
          </div>
        </div>
              )}
      </div>
    </div>
  );
};

export default AdminDashboard;
