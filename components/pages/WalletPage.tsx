'use client'

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, MapPin, QrCode, Ticket } from 'lucide-react';
import { format, parseISO, isBefore, startOfDay, startOfToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ticketService, ApiTicket } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/lib/get-api-error-message';
import { BlurFade } from '@/components/ui/blur-fade';

const DAY_ABBR: Record<number, string> = {
  0: 'Dom',
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
};

const MONTH_ABBR: Record<number, string> = {
  0: 'Jan', 1: 'Fev', 2: 'Mar', 3: 'Abr', 4: 'Mai', 5: 'Jun',
  6: 'Jul', 7: 'Ago', 8: 'Set', 9: 'Out', 10: 'Nov', 11: 'Dez',
};

const formatTicketDate = (dateStr: string) => {
  const d = parseISO(dateStr);
  return {
    dayOfWeek: DAY_ABBR[d.getDay()],
    day: format(d, 'd'),
    month: MONTH_ABBR[d.getMonth()],
    year: format(d, 'yyyy'),
    time: format(d, 'HH:mm', { locale: ptBR }),
  };
};

interface TicketCardProps {
  ticket: ApiTicket;
  isPast: boolean;
}

const TicketCard: React.FC<TicketCardProps> = ({ ticket, isPast }) => {
  const router = useRouter();
  const event = ticket.event;
  if (!event) return null;

  const dateInfo = formatTicketDate(event.date);
  const imageUrl = event.image_url || 'https://placehold.co/600x338/1C1C1E/52525B?text=Evento';

  return (
    <BlurFade delay={0.05} inView>
      <button
        type="button"
        onClick={() => router.push(`/tickets/${ticket.code}`)}
        className="w-full text-left rounded-xl overflow-hidden bg-bg-card border border-border-subtle transition-all duration-default hover:shadow-[0_4px_16px_rgba(0,0,0,0.4)] cursor-pointer group"
      >
        <div className="relative aspect-video overflow-hidden">
          <img
            src={imageUrl}
            alt={event.title}
            className={`w-full h-full object-cover transition-transform duration-default group-hover:scale-105 ${isPast ? 'opacity-60 grayscale' : ''}`}
          />
          <div className="absolute bottom-2 left-2">
            <span className="inline-block px-2.5 py-1 text-body-sm bg-black/55 text-white rounded">
              {ticket.ticket_type?.name || 'Ingresso'}
              {ticket.status === 'used' ? ' · Usado' : ''}
            </span>
          </div>
          <div className="absolute bottom-2 right-2 p-1.5 bg-black/50 rounded">
            <QrCode className="h-4 w-4 text-white" />
          </div>
        </div>

        {/* Info do evento */}
        <div className="flex p-3 sm:p-3.5 border-t border-border-subtle bg-bg-elevated/50">
          {/* Coluna data */}
          <div className="flex flex-col items-center justify-center min-w-[50px] pr-3 border-r border-border-subtle">
            <span className="text-body-sm text-text-secondary capitalize">{dateInfo.dayOfWeek}</span>
            <span className="text-heading-xl font-bold text-text-primary leading-none mt-0.5">{dateInfo.day}</span>
            <span className="text-body-sm text-text-secondary mt-0.5">{dateInfo.month} {dateInfo.year}</span>
          </div>
          {/* Coluna info */}
          <div className="flex-1 min-w-0 pl-3">
            <h3 className="text-body-lg font-semibold text-text-primary line-clamp-2">{event.title}</h3>
            <div className="flex items-center gap-1.5 mt-1.5 text-body-sm text-text-secondary">
              <Clock className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
              <span>{dateInfo.time}</span>
            </div>
            <div className="flex items-start gap-1.5 mt-1 text-body-sm text-text-secondary line-clamp-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-text-secondary" />
              <span>{event.address || event.location || 'Local a confirmar'}</span>
            </div>
          </div>
        </div>
      </button>
    </BlurFade>
  );
};

const TicketCardSkeleton: React.FC = () => (
  <div className="rounded-xl overflow-hidden bg-bg-card border border-border-subtle animate-pulse">
    <div className="aspect-video bg-bg-elevated" />
    <div className="flex p-3 sm:p-3.5 border-t border-border-subtle gap-3">
      <div className="w-12 h-14 bg-bg-elevated rounded" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-bg-elevated rounded w-3/4" />
        <div className="h-3 bg-bg-elevated rounded w-1/3" />
        <div className="h-3 bg-bg-elevated rounded w-1/2" />
      </div>
    </div>
  </div>
);

const WalletPage: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tickets, setTickets] = useState<ApiTicket[]>([]);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const { tickets: list } = await ticketService.getWallet(1, 100);
        setTickets(list.filter((t) => t.status === 'valid' || t.status === 'used'));
      } catch (err) {
        setTickets([]);
        setLoadError(getApiErrorMessage(err, 'Erro ao carregar ingressos'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, router]);

  const today = startOfToday();
  const upcoming = tickets.filter((t) => t.event && !isBefore(startOfDay(parseISO(t.event.date)), today));
  const past = tickets.filter((t) => t.event && isBefore(startOfDay(parseISO(t.event.date)), today));
  const displayList = activeTab === 'upcoming' ? upcoming : past;

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <h1 className="text-heading-xl font-bold text-text-primary">
            Carteira de ingressos
          </h1>
          <div className="flex gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('upcoming')}
              className={`relative pb-1 text-body-md font-medium transition-colors duration-default ${
                activeTab === 'upcoming'
                  ? 'text-brand-primary font-semibold'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Próximos
              {activeTab === 'upcoming' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('past')}
              className={`relative pb-1 text-body-md font-medium transition-colors duration-default ${
                activeTab === 'past'
                  ? 'text-brand-primary font-semibold'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Anteriores
              {activeTab === 'past' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded" />
              )}
            </button>
          </div>
        </div>

        {/* Grid */}
        <div
          key={activeTab}
          className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in"
        >
          {loading ? (
            <>
              <TicketCardSkeleton />
              <TicketCardSkeleton />
              <TicketCardSkeleton />
            </>
          ) : loadError ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
              <Ticket className="h-10 w-10 text-error mb-4" />
              <p className="text-body-lg font-medium text-text-primary">Erro ao carregar ingressos</p>
              <p className="text-body-sm text-text-secondary mt-1">{loadError}</p>
            </div>
          ) : displayList.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
              <Ticket className="h-10 w-10 text-text-secondary mb-4" />
              <p className="text-body-lg font-medium text-text-primary">Nenhum ingresso encontrado</p>
              <p className="text-body-sm text-text-secondary mt-1">
                {activeTab === 'upcoming'
                  ? 'Você não tem ingressos para eventos futuros'
                  : 'Você não tem ingressos de eventos passados'}
              </p>
            </div>
          ) : (
            displayList.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                isPast={activeTab === 'past'}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletPage;
