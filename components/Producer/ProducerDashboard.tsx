'use client'

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Calendar,
  Users,
  Eye,
  Edit,
  Trash2,
  Search,
  CheckCircle,
  Clock,
  XCircle,
  MapPin,
  MoreVertical,
  ChevronRight,
  Ticket,
} from 'lucide-react';
import Link from 'next/link';
import { formatEventDate } from '@/utils/formatDate';
import { useNotifications } from '@/contexts/NotificationContext';
import { useEvents } from '@/hooks/useEvents';
import { getApiErrorMessage } from '@/lib/get-api-error-message';
import { eventService } from '@/services/api';
import CreateEventModal from './CreateEventModal';
import EditEventModal from './EditEventModal';
import TicketTypesModal from './TicketTypesModal';
import ProducerOperationsNav from './ProducerOperationsNav';
import ApiErrorState from '../ui/ApiErrorState';
import { InteractiveHoverButton } from '../ui/interactive-hover-button';
import { BlurFade } from '../ui/blur-fade';
import { MagicCard } from '../ui/magic-card';
import { NumberTicker } from '../ui/number-ticker';
import { ShimmerButton } from '../ui/shimmer-button';
import { Event } from '@/types';

type FilterTab = 'all' | 'APPROVED' | 'PENDING' | 'REJECTED';

const ProducerDashboard: React.FC = () => {
  const { addNotification } = useNotifications();
  const { events, loading, error, loadEvents, deleteEvent } = useEvents();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [ticketTypesEvent, setTicketTypesEvent] = useState<Event | null>(null);
  const [salesByEvent, setSalesByEvent] = useState<
    Record<string, { total_revenue_cents: number; tickets_issued: number; checkins_count: number }>
  >({});
  const [salesStatus, setSalesStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [salesRetryKey, setSalesRetryKey] = useState(0);

  useEffect(() => {
    const approved = events.filter((e) => e.status === 'APPROVED');
    if (approved.length === 0) {
      setSalesStatus('idle');
      return;
    }

    setSalesStatus('loading');
    Promise.all(
      approved.map(async (event) => {
        try {
          const data = await eventService.getEventSales(event.id);
          return [event.id, data.summary] as const;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      const map: Record<string, { total_revenue_cents: number; tickets_issued: number; checkins_count: number }> = {};
      let successCount = 0;
      for (const entry of results) {
        if (entry) {
          map[entry[0]] = entry[1];
          successCount += 1;
        }
      }
      setSalesByEvent(map);
      // Se nenhuma chamada de vendas respondeu, os números não são confiáveis —
      // marcar erro em vez de exibir zeros como se fossem dados reais.
      setSalesStatus(successCount > 0 ? 'ok' : 'error');
    });
  }, [events, salesRetryKey]);

  const handleDeleteEvent = async (eventId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este evento?')) {
      try {
        await deleteEvent(eventId);
        addNotification({
          title: 'Evento excluído',
          message: 'O evento foi excluído com sucesso',
          type: 'success',
        });
        setMenuOpen(null);
      } catch (error: unknown) {
        addNotification({
          title: 'Erro ao excluir evento',
          message: getApiErrorMessage(error, 'Ocorreu um erro ao excluir o evento'),
          type: 'error',
        });
      }
    }
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setIsEditModalOpen(true);
    setMenuOpen(null);
  };

  const statusConfig = {
    APPROVED: {
      label: 'Aprovado',
      icon: CheckCircle,
      className: 'bg-success/15 text-success border-success/30',
    },
    PENDING: {
      label: 'Pendente',
      icon: Clock,
      className: 'bg-warning/15 text-warning border-warning/30',
    },
    REJECTED: {
      label: 'Rejeitado',
      icon: XCircle,
      className: 'bg-error/15 text-error border-error/30',
    },
  };

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
    const Icon = config.icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.className}`}
      >
        <Icon className="h-3.5 w-3.5" />
        {config.label}
      </span>
    );
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = activeFilter === 'all' || event.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const stats = [
    {
      label: 'Total',
      value: events.length,
      icon: Calendar,
      gradientFrom: '#FF3366',
      gradientTo: '#FF6B35',
    },
    {
      label: 'Aprovados',
      value: events.filter((e) => e.status === 'APPROVED').length,
      icon: CheckCircle,
      gradientFrom: '#22C55E',
      gradientTo: '#16a34a',
    },
    {
      label: 'Pendentes',
      value: events.filter((e) => e.status === 'PENDING').length,
      icon: Clock,
      gradientFrom: '#F59E0B',
      gradientTo: '#d97706',
    },
    {
      label: 'Ingressos vendidos',
      value: Object.values(salesByEvent).reduce((sum, s) => sum + s.tickets_issued, 0) ||
        events.reduce((sum, e) => sum + (e.attendees_count ?? 0), 0),
      icon: Users,
      gradientFrom: '#3b82f6',
      gradientTo: '#2563eb',
      fromSales: true,
    },
    {
      label: 'Receita',
      value: Object.values(salesByEvent).reduce((sum, s) => sum + s.total_revenue_cents, 0) / 100,
      icon: Ticket,
      gradientFrom: '#a855f7',
      gradientTo: '#7c3aed',
      isCurrency: true,
      fromSales: true,
    },
  ];

  const filterOptions: { value: FilterTab; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'APPROVED', label: 'Aprovados' },
    { value: 'PENDING', label: 'Pendentes' },
    { value: 'REJECTED', label: 'Rejeitados' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-8">
            <div className="flex justify-between items-center">
              <div>
                <div className="h-9 bg-bg-card rounded w-48 mb-2" />
                <div className="h-4 bg-bg-card rounded w-64" />
              </div>
              <div className="h-11 w-40 bg-bg-card rounded-full" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-bg-card rounded-card" />
              ))}
            </div>
            <div className="space-y-4">
              <div className="h-12 bg-bg-card rounded-xl w-full max-w-md" />
              <div className="flex gap-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-10 w-24 bg-bg-card rounded-full" />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-36 bg-bg-card rounded-card" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ProducerOperationsNav />
          <div className="mb-10">
            <h1 className="text-heading-xl md:text-display-lg font-bold text-text-primary mb-1">
              Meus Eventos
            </h1>
            <p className="text-body-md text-text-secondary">
              Gerencie e acompanhe seus eventos
            </p>
          </div>
          <ApiErrorState onRetry={() => loadEvents()} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProducerOperationsNav />

        {/* Header */}
        <BlurFade delay={0.1}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
            <div>
              <h1 className="text-heading-xl md:text-display-lg font-bold text-text-primary mb-1">
                Meus Eventos
              </h1>
              <p className="text-body-md text-text-secondary">
                Gerencie e acompanhe seus eventos
              </p>
            </div>
            <InteractiveHoverButton
              onClick={() => setIsCreateModalOpen(true)}
              className="whitespace-nowrap"
            >
              Criar Evento
            </InteractiveHoverButton>
          </div>
        </BlurFade>

        {/* Aviso quando os dados de vendas estão indisponíveis (não mostrar zeros como se fossem reais) */}
        {salesStatus === 'error' && (
          <div className="mb-6">
            <ApiErrorState
              compact
              title="Dados de vendas indisponíveis no momento"
              onRetry={() => setSalesRetryKey((k) => k + 1)}
            />
          </div>
        )}

        {/* Stats with MagicCard + NumberTicker */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
          {stats.map((stat, index) => {
            const salesUnavailable = 'fromSales' in stat && stat.fromSales && salesStatus === 'error';
            return (
            <BlurFade key={stat.label} delay={0.05 * index} inView>
              <MagicCard
                gradientFrom={stat.gradientFrom}
                gradientTo={stat.gradientTo}
                gradientOpacity={0.12}
                gradientSize={100}
                className="bg-bg-card border border-border-subtle rounded-card p-5 hover:shadow-card-glow transition-shadow"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="p-2.5 rounded-xl"
                    style={{
                      background: `linear-gradient(135deg, ${stat.gradientFrom}20, ${stat.gradientTo}20)`,
                    }}
                  >
                    <stat.icon className="h-5 w-5" style={{ color: stat.gradientFrom }} />
                  </div>
                  <div>
                    {salesUnavailable ? (
                      <p className="text-2xl font-bold text-text-muted" title="Dados indisponíveis">—</p>
                    ) : (
                      <NumberTicker
                        value={stat.value}
                        startValue={0}
                        delay={index * 0.1}
                        decimalPlaces={'isCurrency' in stat && stat.isCurrency ? 2 : 0}
                        className="text-2xl font-bold text-text-primary"
                      />
                    )}
                    <p className="text-body-sm text-text-muted">{stat.label}</p>
                  </div>
                </div>
              </MagicCard>
            </BlurFade>
            );
          })}
        </div>

        {/* Filters */}
        <BlurFade delay={0.15} inView>
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted" />
              <input
                type="text"
                placeholder="Buscar eventos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide py-1">
              {filterOptions.map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full font-medium text-body-md whitespace-nowrap transition-all duration-default ${
                    activeFilter === filter.value
                      ? 'bg-gradient-brand text-white shadow-btn-cta'
                      : 'bg-bg-card text-text-secondary border border-border-subtle hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </BlurFade>

        {/* Events List */}
        {filteredEvents.length === 0 ? (
          <BlurFade delay={0.1} inView>
            <div className="rounded-card border border-border-subtle bg-bg-card p-16 text-center">
              <div className="inline-flex p-4 rounded-full bg-bg-elevated mb-6">
                <Calendar className="h-14 w-14 text-text-muted" />
              </div>
              <h3 className="text-heading-lg font-semibold text-text-primary mb-2">
                Nenhum evento encontrado
              </h3>
              <p className="text-body-md text-text-secondary mb-8 max-w-sm mx-auto">
                {searchTerm
                  ? 'Tente ajustar sua busca ou filtros'
                  : 'Comece criando seu primeiro evento'}
              </p>
              {!searchTerm && (
                <ShimmerButton
                  onClick={() => setIsCreateModalOpen(true)}
                  className="rounded-full px-6 py-3"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Criar Primeiro Evento
                </ShimmerButton>
              )}
            </div>
          </BlurFade>
        ) : (
          <div className="space-y-4">
            {filteredEvents.map((event, index) => (
              <BlurFade key={event.id} delay={index * 0.03} inView>
                <MagicCard
                  gradientFrom="#FF3366"
                  gradientTo="#FF6B35"
                  gradientOpacity={0.08}
                  gradientSize={120}
                  className="bg-bg-card border border-border-subtle rounded-card overflow-hidden hover:shadow-card-glow transition-all duration-default group"
                >
                  <div className="p-6">
                    <div className="flex gap-4">
                      {/* Event Image */}
                      <div className="hidden sm:block flex-shrink-0">
                        <Link href={`/producer/events/${event.id}`}>
                          <img
                            src={event.image || '/event-placeholder.svg'}
                            alt={event.title}
                            className="w-24 h-24 object-cover rounded-xl group-hover:scale-105 transition-transform duration-default"
                          />
                        </Link>
                      </div>

                      {/* Event Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <Link
                                href={`/producer/events/${event.id}`}
                                className="text-heading-lg font-semibold text-text-primary hover:text-brand-primary transition-colors truncate"
                              >
                                {event.title}
                              </Link>
                              {getStatusBadge(event.status)}
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-body-md text-text-secondary mb-3">
                              <div className="flex items-center gap-1.5">
                                <Calendar className="h-4 w-4 text-text-muted" />
                                <span>{formatEventDate(event.date, event.time)}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-text-muted" />
                                <span className="truncate max-w-xs">{event.location}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Users className="h-4 w-4 text-text-muted" />
                                <span>
                                  {salesByEvent[event.id]?.tickets_issued ?? event.attendees_count ?? 0} vendidos ·{' '}
                                  {salesByEvent[event.id]?.checkins_count ?? event.checked_in_count ?? 0} check-ins
                                </span>
                              </div>
                              {salesByEvent[event.id] && salesByEvent[event.id].total_revenue_cents > 0 && (
                                <div className="flex items-center gap-1.5">
                                  <Ticket className="h-4 w-4 text-text-muted" />
                                  <span>
                                    R$ {(salesByEvent[event.id].total_revenue_cents / 100).toFixed(2)} receita
                                  </span>
                                </div>
                              )}
                            </div>
                            <Link
                              href={`/producer/events/${event.id}`}
                              className="inline-flex items-center gap-1 text-body-sm font-medium text-brand-primary hover:text-brand-secondary transition-colors"
                            >
                              Ver operacao
                              <ChevronRight className="h-4 w-4" />
                            </Link>
                          </div>

                          {/* Actions Menu */}
                          <div className="relative flex-shrink-0">
                            <button
                              onClick={() => setMenuOpen(menuOpen === event.id ? null : event.id)}
                              className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                              aria-label="Opções do evento"
                            >
                              <MoreVertical className="h-5 w-5" />
                            </button>

                            {menuOpen === event.id && (
                              <>
                                <div
                                  className="fixed inset-0 z-10"
                                  onClick={() => setMenuOpen(null)}
                                />
                                <div className="absolute right-0 mt-2 w-48 bg-bg-elevated rounded-xl shadow-modal border border-border-subtle py-1.5 z-20">
                                  <Link
                                    href={`/events/${event.id}`}
                                    className="flex items-center gap-2.5 px-4 py-2.5 text-body-md text-text-secondary hover:bg-bg-card hover:text-text-primary"
                                    onClick={() => setMenuOpen(null)}
                                  >
                                    <Eye className="h-4 w-4" />
                                    Ver Detalhes
                                  </Link>
                                  <button
                                    onClick={() => {
                                      setTicketTypesEvent(event);
                                      setMenuOpen(null);
                                    }}
                                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-body-md text-text-secondary hover:bg-bg-card hover:text-text-primary"
                                  >
                                    <Ticket className="h-4 w-4" />
                                    Gerenciar lotes
                                  </button>
                                  <button
                                    onClick={() => handleEditEvent(event)}
                                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-body-md text-text-secondary hover:bg-bg-card hover:text-text-primary"
                                  >
                                    <Edit className="h-4 w-4" />
                                    Editar
                                  </button>
                                  <button
                                    onClick={() => handleDeleteEvent(event.id)}
                                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-body-md text-error hover:bg-error/10"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Excluir
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </MagicCard>
              </BlurFade>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      <EditEventModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEvent(null);
        }}
        event={selectedEvent}
      />
      <TicketTypesModal
        isOpen={!!ticketTypesEvent}
        eventId={ticketTypesEvent?.id || ''}
        eventTitle={ticketTypesEvent?.title || ''}
        onClose={() => setTicketTypesEvent(null)}
      />
    </div>
  );
};

export default ProducerDashboard;
