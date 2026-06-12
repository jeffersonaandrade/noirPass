'use client'

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Heart,
  MapPin,
  Calendar,
  Share2,
  ArrowLeft,
  CheckCircle,
  MessageCircle,
  Crown,
  Send,
  Banknote,
  Star,
  QrCode,
  Ticket,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Event, EventCategory, Comment, Review } from '@/types';
import { formatEventDate } from '@/utils/formatDate';
import { formatPrice, formatFreeEvent } from '@/utils/formatPrice';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { eventService, commentService, reviewService, ticketTypeService, ticketService, ApiTicket, ApiTicketType, ApiReview, Comment as ApiComment } from '@/services/api';
import { useEventActions } from '@/hooks/useEventActions';
import EventCheckout from '@/components/Tickets/EventCheckout';
import EventCheckinSection from '@/components/Events/EventCheckinSection';
import { CATEGORY_LABELS } from '@/constants/categories';
import { BlurFade } from '../ui/blur-fade';
import { MagicCard } from '../ui/magic-card';
import { NumberTicker } from '../ui/number-ticker';
import { ShimmerButton } from '../ui/shimmer-button';

const EventDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const { toggleFavorite, toggleAttendance, addComment, addReview, checkUserAttendance } = useEventActions();

  const [event, setEvent] = useState<Event | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  const [isAttending, setIsAttending] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewContent, setNewReviewContent] = useState('');
  const [ticketTypes, setTicketTypes] = useState<ApiTicketType[]>([]);
  const [userTickets, setUserTickets] = useState<ApiTicket[]>([]);
  const [eventSalesStats, setEventSalesStats] = useState<{
    tickets_issued: number
    checkins_count: number
  } | null>(null);
  const ticketSectionRef = useRef<HTMLDivElement>(null);
  const checkinSectionRef = useRef<HTMLDivElement>(null);

  const refreshUserTickets = React.useCallback(async () => {
    if (!id || !user) return;
    try {
      const { tickets } = await ticketService.getWallet(1, 100);
      setUserTickets(tickets.filter((t) => t.event_id === id && t.status === 'valid'));
    } catch {
      setUserTickets([]);
    }
  }, [id, user]);

  const hasValidTicket = userTickets.length > 0;

  const refreshUserAttendance = React.useCallback(async () => {
    if (!id || !user) return;
    try {
      const userAttendance = await checkUserAttendance(id, user.id, user.role);
      if (userAttendance) {
        setIsAttending(true);
        setAttendanceId(userAttendance.id);
      } else {
        setIsAttending(false);
        setAttendanceId(null);
      }
    } catch {
      setIsAttending(false);
      setAttendanceId(null);
    }
  }, [id, user, checkUserAttendance]);

  const refreshEventSalesStats = React.useCallback(async () => {
    if (!id) return;
    try {
      const data = await eventService.getEventSales(id);
      setEventSalesStats({
        tickets_issued: data.summary.tickets_issued,
        checkins_count: data.summary.checkins_count,
      });
    } catch {
      setEventSalesStats(null);
    }
  }, [id]);

  useEffect(() => {
    const loadEventAndAttendance = async () => {
      if (!id) return;
      setLoading(true);

      try {
        if (user) {
          await refreshUserAttendance();
          await refreshUserTickets();
        }

        const apiEvent = await eventService.getEvent(id);
        try {
          const types = await ticketTypeService.getByEvent(id);
          setTicketTypes(types);
        } catch {
          setTicketTypes([]);
        }
        let apiComments: ApiComment[] = [];
        try {
          const commentsResponse = await commentService.getEventComments(id);
          apiComments = Array.isArray(commentsResponse)
            ? commentsResponse
            : (commentsResponse as { data?: ApiComment[]; comments?: ApiComment[] })?.data ||
              (commentsResponse as { comments?: ApiComment[] })?.comments ||
              [];
        } catch {
          apiComments = [];
        }

        const formattedComments: Comment[] = apiComments.map((comment) => ({
          ...comment,
          user: {
            ...comment.user,
            role: 'CLIENT' as const,
            created_at: comment.created_at,
            updated_at: comment.updated_at,
          },
        }));

        const formattedEvent: Event = {
          id: apiEvent.id,
          title: apiEvent.title,
          description: apiEvent.description,
          image: apiEvent.image_url || undefined,
          date: apiEvent.date.split('T')[0],
          time: apiEvent.date.split('T')[1]?.split('+')[0] || '19:00',
          location: apiEvent.location,
          address: apiEvent.address || apiEvent.location,
          category: apiEvent.category.toLowerCase() as EventCategory,
          price: apiEvent.valor ?? apiEvent.price ?? undefined,
          capacity: undefined,
          producer_id: apiEvent.created_by_id,
          producer: apiEvent.created_by
            ? {
                id: apiEvent.created_by.id,
                name: apiEvent.created_by.name,
                email: apiEvent.created_by.email,
                role: 'PRODUCER' as const,
                created_at: apiEvent.created_at,
                updated_at: apiEvent.updated_at,
              }
            : undefined,
          status: apiEvent.approved ? 'APPROVED' : 'PENDING',
          created_at: apiEvent.created_at,
          updated_at: apiEvent.updated_at,
          attendees: [],
          attendees_count: apiEvent.attendances_count ?? 0,
          checked_in_count: apiEvent.checked_in_count,
          favorites: [],
          favorites_count: apiEvent.favorites_count ?? 0,
          comments: formattedComments,
          comments_count: formattedComments.length,
          vip_list: apiEvent.vip_list || [],
          tags: Array.isArray(apiEvent.tags) ? apiEvent.tags : [],
          reviews_avg: apiEvent.reviews_avg,
          reviews_count: apiEvent.reviews_count,
          reviews_distribution: apiEvent.reviews_distribution,
        };

        setEvent(formattedEvent);

        // Load reviews
        try {
          const revRes = await reviewService.getEventReviews(id, 1, 20);
          const revList = revRes.reviews || [];
          const formattedReviews: Review[] = revList.map((r: ApiReview) => ({
            id: r.id,
            rating: r.rating,
            content: r.content,
            user_id: r.user_id,
            user: {
              id: r.user?.id,
              name: r.user?.name,
              email: r.user?.email,
              role: 'CLIENT' as const,
              created_at: r.created_at,
              updated_at: r.updated_at,
            },
            event_id: r.event_id,
            created_at: r.created_at,
            updated_at: r.updated_at,
          }));
          setReviews(formattedReviews);
          if (user) {
            const myReview = formattedReviews.find((r) => r.user_id === user.id);
            setUserReview(myReview || null);
          }
        } catch {
          setReviews([]);
          setUserReview(null);
        }
      } catch {
        addNotification({
          title: 'Erro ao carregar evento',
          message: 'Não foi possível carregar as informações do evento',
          type: 'error',
        });
      } finally {
        setLoading(false);
      }
    };

    loadEventAndAttendance();
  }, [id, user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!event || !user) return;
    const isOperator =
      user.role === 'ADMIN' ||
      user.role === 'PRODUCER' ||
      user.id === event.producer_id;
    if (isOperator) {
      refreshEventSalesStats();
    }
  }, [event, user, refreshEventSalesStats]);

  const handleFavorite = async () => {
    if (!event || !user || actionLoading) return;
    setActionLoading(true);
    try {
      await toggleFavorite(event.id, isFavorited);
      setIsFavorited(!isFavorited);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAttend = async () => {
    if (!event || !user || actionLoading) return;
    setActionLoading(true);
    try {
      const result = await toggleAttendance(
        event.id,
        isAttending,
        user.id,
        user.role,
        attendanceId || undefined
      );
      // Usar diretamente a resposta do POST /attend (não chamar GET user-attendance,
      // pois ele pode retornar 404 e sobrescrever o estado com null)
      setIsAttending(result.isAttending);
      setAttendanceId(result.attendance?.id ?? null);

      if (result.isAttending) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            ticketSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
        });
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        text: event?.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      addNotification({
        title: 'Link copiado',
        message: 'Link do evento copiado para a área de transferência',
        type: 'success',
      });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !event || actionLoading) return;
    if (!hasValidTicket) {
      addNotification({
        title: 'Ingresso necessário',
        message: 'Apenas quem possui ingresso pode avaliar o evento.',
        type: 'warning',
      });
      return;
    }
    if (userReview) {
      addNotification({ title: 'Você já avaliou', message: 'Você já avaliou este evento.', type: 'info' });
      return;
    }
    setActionLoading(true);
    try {
      const review = await addReview(event.id, newReviewRating, newReviewContent || undefined);
      if (review) {
        setUserReview(review);
        setReviews((prev) => [review, ...prev]);
        setEvent((prev) => {
          if (!prev) return null;
          const count = (prev.reviews_count ?? 0) + 1;
          const avg = prev.reviews_avg ?? 0;
          const newAvg = (avg * (count - 1) + newReviewRating) / count;
          const dist = prev.reviews_distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
          const key = newReviewRating as 1 | 2 | 3 | 4 | 5;
          return {
            ...prev,
            reviews_count: count,
            reviews_avg: Math.round(newAvg * 10) / 10,
            reviews_distribution: { ...dist, [key]: dist[key] + 1 },
          };
        });
        setNewReviewRating(5);
        setNewReviewContent('');
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user || !event || actionLoading) return;
    setActionLoading(true);
    try {
      const comment = await addComment(event.id, newComment);
      const formattedComment: Comment = {
        ...comment,
        user: {
          ...comment.user,
          role: 'CLIENT' as const,
          created_at: comment.created_at,
          updated_at: comment.updated_at,
        },
      };
      setEvent((prev) =>
        prev ? { ...prev, comments: [formattedComment, ...(prev.comments || [])] } : null
      );
      setNewComment('');
    } finally {
      setActionLoading(false);
    }
  };

  const getCategoryLabel = (category: string) => {
    return CATEGORY_LABELS[category] || category || 'Outros';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="animate-pulse">
          <div className="h-[400px] md:h-[500px] bg-bg-card" />
          <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10">
            <div className="bg-bg-card rounded-card p-6 md:p-8 mb-6 border border-border-subtle">
              <div className="h-10 bg-bg-elevated rounded w-3/4 mb-4" />
              <div className="h-4 bg-bg-elevated rounded w-1/2 mb-8" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-20 bg-bg-elevated rounded-xl" />
                ))}
              </div>
              <div className="space-y-3">
                <div className="h-4 bg-bg-elevated rounded" />
                <div className="h-4 bg-bg-elevated rounded" />
                <div className="h-4 bg-bg-elevated rounded w-3/4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <BlurFade>
          <div className="text-center max-w-md">
            <div className="inline-flex p-4 rounded-full bg-bg-card mb-6">
              <Calendar className="h-12 w-12 text-text-muted" />
            </div>
            <h1 className="text-heading-xl font-bold text-text-primary mb-4">
              Evento não encontrado
            </h1>
            <p className="text-body-md text-text-secondary mb-8">
              O evento que você procura não existe ou foi removido.
            </p>
            <ShimmerButton onClick={() => router.push('/')} className="rounded-full px-6 py-3">
              Voltar ao Feed
            </ShimmerButton>
          </div>
        </BlurFade>
      </div>
    );
  }

  const displayPrice =
    event.price !== undefined && event.price > 0 ? formatPrice(event.price) : formatFreeEvent();

  const isPaidEvent = event.price !== undefined && event.price > 0;

  const showParticipantes = user && (user.role === 'ADMIN' || user.role === 'PRODUCER');
  const canCheckin = user && (user.id === event.producer_id || user.role === 'ADMIN');
  const ticketsSold = eventSalesStats?.tickets_issued ?? 0;
  const ticketCheckins = eventSalesStats?.checkins_count ?? 0;

  const infoItems = [
    {
      icon: Calendar,
      label: 'Data e Hora',
      value: formatEventDate(event.date, event.time),
      gradientFrom: '#FF3366',
      gradientTo: '#FF6B35',
      useNumberTicker: false,
    },
    {
      icon: MapPin,
      label: 'Local',
      value: event.location,
      gradientFrom: '#3b82f6',
      gradientTo: '#2563eb',
      useNumberTicker: false,
    },
    ...(showParticipantes
      ? [
          {
            icon: Ticket,
            label: 'Ingressos',
            value: ticketsSold,
            valueSuffix: ` vendidos · ${ticketCheckins} check-ins`,
            gradientFrom: '#22C55E',
            gradientTo: '#16a34a',
            useNumberTicker: true,
          },
        ]
      : []),
    {
      icon: Banknote,
      label: 'Valor',
      value: displayPrice,
      gradientFrom: '#FF3366',
      gradientTo: '#FF6B35',
      useNumberTicker: false,
      highlight: isPaidEvent,
    },
  ];

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Hero Image */}
      <div className="relative h-[400px] md:h-[500px] bg-bg-secondary overflow-hidden">
        <img
          src={event.image || '/event-placeholder.svg'}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-hero-overlay opacity-90" />

        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="absolute top-4 left-4 p-2.5 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-xl transition-colors text-white"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        {/* Action Buttons */}
        {user && (
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              onClick={handleFavorite}
              disabled={actionLoading}
              className={`p-2.5 backdrop-blur-md rounded-xl transition-all ${
                isFavorited
                  ? 'bg-brand-primary text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
              aria-label={isFavorited ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            >
              <Heart className={`h-5 w-5 ${isFavorited ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleShare}
              className="p-2.5 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-xl transition-colors text-white"
              aria-label="Compartilhar"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10 pb-16">
        {/* Main Card */}
        <BlurFade delay={0.1}>
          <MagicCard
            gradientFrom="#FF3366"
            gradientTo="#FF6B35"
            gradientOpacity={0.08}
            gradientSize={140}
            className="bg-bg-card border border-border-subtle rounded-card overflow-hidden p-6 md:p-8 mb-6 shadow-modal"
          >
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-heading-xl md:text-display-lg font-bold text-text-primary">
                {event.title}
              </h1>
              <span className="px-3 py-1 rounded-full text-label font-semibold bg-brand-primary/15 text-brand-primary border border-brand-primary/30 pill-category">
                {getCategoryLabel(event.category)}
              </span>
              {Array.isArray(event.tags) && event.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {event.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full text-body-sm bg-bg-elevated text-text-secondary border border-border-subtle"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <p className="text-body-md text-text-secondary mb-2">
              por{' '}
              <Link
                href={`/producers/${event.producer_id}`}
                className="text-brand-primary hover:underline font-medium"
              >
                {event.producer?.name || 'Produtor'}
              </Link>
            </p>
            {event.address && event.address !== event.location && (
              <div className="flex items-center gap-2 mb-8">
                <MapPin className="h-5 w-5 flex-shrink-0 text-[#3b82f6]" />
                <p className="text-body-md text-text-primary">{event.address}</p>
              </div>
            )}
            {(!event.address || event.address === event.location) && <div className="mb-8" />}

            {/* Info Grid - Bento-style cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {infoItems.map((item, index) => (
                <BlurFade key={item.label} delay={0.05 * index} inView>
                  <MagicCard
                    gradientFrom={item.gradientFrom}
                    gradientTo={item.gradientTo}
                    gradientOpacity={item.highlight ? 0.15 : 0.08}
                    gradientSize={100}
                    className={`flex flex-col gap-4 p-5 rounded-xl border transition-all ${
                      item.highlight
                        ? 'bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5 border-brand-primary/30 hover:shadow-card-glow'
                        : 'bg-bg-elevated border-border-subtle'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="p-3 rounded-xl flex-shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${item.gradientFrom}20, ${item.gradientTo}20)`,
                        }}
                      >
                        <item.icon className="h-5 w-5" style={{ color: item.gradientFrom }} />
                      </div>
                      <span className="text-label text-text-muted uppercase tracking-wider font-semibold">
                        {item.label}
                      </span>
                    </div>
                    <div className="min-w-0">
                      {item.useNumberTicker ? (
                        <p className="text-heading-md font-bold text-text-primary">
                          <NumberTicker value={item.value as number} delay={index * 0.1} />
                          <span className="text-body-md font-medium text-text-secondary ml-1">
                            {item.valueSuffix}
                          </span>
                        </p>
                      ) : (
                        <p
                          className={`font-semibold truncate ${
                            item.highlight ? 'text-heading-md text-brand-primary' : 'text-body-lg text-text-primary'
                          }`}
                        >
                          {item.highlight && (
                            <span className="text-white">a partir de </span>
                          )}
                          {item.value}
                        </p>
                      )}
                    </div>
                  </MagicCard>
                </BlurFade>
              ))}
            </div>

            {/* Sobre o Evento */}
            <BlurFade delay={0.15} inView>
              <MagicCard
                gradientFrom="#FF3366"
                gradientTo="#FF6B35"
                gradientOpacity={0.06}
                gradientSize={120}
                className="mb-6 p-5 md:p-6 rounded-xl border border-border-subtle bg-bg-elevated"
              >
                <h2 className="text-heading-md font-semibold text-text-primary mb-3">
                  Sobre o Evento
                </h2>
                <p className="text-body-lg text-text-secondary leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </p>
              </MagicCard>
            </BlurFade>

            {/* Checkout de ingressos */}
            {user && !hasValidTicket && id && (
              <EventCheckout
                eventId={id}
                ticketTypes={ticketTypes}
                onSuccess={() => {
                  refreshUserTickets();
                  refreshUserAttendance();
                }}
                addNotification={addNotification}
              />
            )}

            {/* CTA Buttons */}
            {user && (
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <button
                  onClick={handleAttend}
                  disabled={actionLoading}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold transition-all ${
                    isAttending
                      ? 'bg-success hover:bg-success/90 text-white shadow-btn-cta'
                      : 'border border-border-default text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  {actionLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      <span>Processando...</span>
                    </>
                  ) : isAttending ? (
                    <>
                      <CheckCircle className="h-5 w-5" />
                      <span>Remover interesse</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="h-5 w-5" />
                      <span>Tenho interesse</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleShare}
                  className="px-6 py-4 border border-border-default rounded-xl font-semibold text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors flex items-center justify-center gap-2"
                >
                  <Share2 className="h-5 w-5" />
                  <span>Compartilhar</span>
                </button>
              </div>
            )}

            {!user && (
              <div className="mb-8 p-6 bg-bg-elevated rounded-xl text-center border border-border-subtle">
                <p className="text-body-md text-text-secondary mb-4">
                  Faça login para comprar ingressos ou demonstrar interesse
                </p>
                <ShimmerButton
                  onClick={() => router.push('/login')}
                  className="rounded-full px-6 py-3"
                >
                  Fazer Login
                </ShimmerButton>
              </div>
            )}

            {/* Ingresso com QR Code */}
            {user && hasValidTicket && (
              <div ref={ticketSectionRef}>
              <BlurFade delay={0.12} inView>
                <MagicCard
                  gradientFrom="#22C55E"
                  gradientTo="#16a34a"
                  gradientOpacity={0.08}
                  gradientSize={100}
                  className="bg-bg-card border border-border-subtle rounded-card p-6 mb-6"
                >
                  <div className="flex items-center gap-2 mb-4">
                    <QrCode className="h-5 w-5 text-success" />
                    <h2 className="text-heading-md font-semibold text-text-primary">
                      {userTickets.length > 1 ? 'Seus Ingressos' : 'Seu Ingresso'}
                    </h2>
                  </div>
                  <p className="text-body-sm text-text-secondary mb-4">
                    Apresente este QR Code na entrada do evento
                  </p>
                  <div className="space-y-6">
                    {userTickets.map((ticket) => (
                      <div key={ticket.code} className="flex flex-col sm:flex-row items-center gap-6">
                        <div className="p-4 bg-white rounded-xl">
                          <QRCodeSVG value={ticket.code} size={160} level="M" />
                        </div>
                        <div className="text-center sm:text-left">
                          <p className="text-body-sm font-medium text-text-primary mb-1">
                            {ticket.ticket_type?.name || 'Ingresso'}
                          </p>
                          <p className="text-body-sm text-text-muted mb-1">Código do ingresso</p>
                          <p className="font-mono text-body-md text-text-primary break-all">{ticket.code}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </MagicCard>
              </BlurFade>
              </div>
            )}
          </MagicCard>
        </BlurFade>

        {/* Check-in (produtor/admin) */}
        {canCheckin && (
          <div ref={checkinSectionRef}>
            <EventCheckinSection
              eventId={event.id}
              addNotification={addNotification}
              onCheckinSuccess={refreshEventSalesStats}
            />
          </div>
        )}

        {canCheckin && (
          <div className="fixed bottom-20 left-0 right-0 z-40 px-4 sm:hidden">
            <button
              type="button"
              onClick={() => {
                document.getElementById('checkin')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3b82f6] px-4 py-3 text-sm font-semibold text-white shadow-lg"
            >
              <QrCode className="h-4 w-4" />
              Ir para check-in
            </button>
          </div>
        )}

        {/* VIP List */}
        {user?.role === 'PRODUCER' && event.vip_list && event.vip_list.length > 0 && (
          <BlurFade delay={0.15} inView>
            <MagicCard
              gradientFrom="#FFD60A"
              gradientTo="#FF6B35"
              gradientOpacity={0.1}
              gradientSize={120}
              className="bg-bg-card border border-border-subtle rounded-card p-6 md:p-8 mb-6"
            >
              <div className="flex items-center gap-2 mb-6">
                <Crown className="h-5 w-5 text-brand-secondary" />
                <h2 className="text-heading-md font-semibold text-text-primary">
                  Lista VIP ({event.vip_list.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {event.vip_list.map((vipId, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-3 bg-bg-elevated rounded-xl border border-border-subtle"
                  >
                    <Crown className="h-4 w-4 text-brand-secondary flex-shrink-0" />
                    <span className="text-body-md font-medium text-text-primary truncate">
                      {vipId}
                    </span>
                  </div>
                ))}
              </div>
            </MagicCard>
          </BlurFade>
        )}

        {/* Reviews / Avaliações */}
        <BlurFade delay={0.2} inView>
          <MagicCard
            gradientFrom="#FFD60A"
            gradientTo="#FF6B35"
            gradientOpacity={0.06}
            gradientSize={100}
            className="bg-bg-card border border-border-subtle rounded-card p-6 md:p-8 mb-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              <h2 className="text-heading-md font-semibold text-text-primary">
                Avaliações {event.reviews_count != null && event.reviews_count > 0 && `(${event.reviews_count})`}
              </h2>
            </div>

            {(event.reviews_count ?? 0) > 0 ? (
              <>
                <div className="flex flex-wrap items-center gap-6 mb-8">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold text-text-primary">
                      {(event.reviews_avg ?? 0).toFixed(1)}
                    </span>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-5 w-5 ${
                            star <= Math.round(event.reviews_avg ?? 0)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-border-default'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {event.reviews_distribution && (
                    <div className="flex-1 min-w-[200px] space-y-1">
                      {([5, 4, 3, 2, 1] as const).map((rating) => {
                        const count = event.reviews_distribution![rating] ?? 0;
                        const total = event.reviews_count ?? 1;
                        const pct = total > 0 ? (count / total) * 100 : 0;
                        return (
                          <div key={rating} className="flex items-center gap-2">
                            <span className="text-body-sm text-text-muted w-12">{rating} ★</span>
                            <div className="flex-1 h-2 bg-bg-elevated rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-500 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-body-sm text-text-muted w-6">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {user && hasValidTicket && !userReview && (
                  <form onSubmit={handleReviewSubmit} className="mb-8 p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                    <p className="text-body-sm text-text-secondary mb-3">
                      Você confirmou presença. Avalie o evento:
                    </p>
                    <div className="flex gap-1 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className="p-1 hover:scale-110 transition-transform"
                          aria-label={`${star} estrelas`}
                        >
                          <Star
                            className={`h-8 w-8 ${
                              star <= newReviewRating ? 'fill-amber-400 text-amber-400' : 'text-border-default'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={newReviewContent}
                      onChange={(e) => setNewReviewContent(e.target.value)}
                      placeholder="Conte como foi a experiência (opcional)"
                      rows={2}
                      className="w-full px-4 py-3 bg-bg-card border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary mb-3 resize-none"
                    />
                    <ShimmerButton
                      type="submit"
                      disabled={actionLoading}
                      className="rounded-full px-5 py-2.5 text-body-sm"
                    >
                      Enviar Avaliação
                    </ShimmerButton>
                  </form>
                )}

                {user && hasValidTicket && userReview && (
                  <div className="mb-6 p-4 bg-success/10 rounded-xl border border-success/30">
                    <p className="text-body-sm text-text-secondary">
                      ✓ Você avaliou com {userReview.rating} estrelas
                    </p>
                  </div>
                )}

                <div className="space-y-4">
                  {reviews
                    .filter((review) => review.content && review.content.trim())
                    .map((review) => (
                    <div
                      key={review.id}
                      className="flex gap-3 p-4 bg-bg-elevated rounded-xl border border-border-subtle"
                    >
                      <div className="h-10 w-10 bg-bg-card rounded-full flex items-center justify-center flex-shrink-0 border border-border-subtle">
                        <span className="text-text-secondary text-body-md font-semibold">
                          {review.user?.name?.charAt(0).toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-body-md text-text-primary">
                            {review.user?.name}
                          </span>
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  s <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-border-default'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-body-sm text-text-muted">
                            {new Date(review.created_at).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-body-md text-text-secondary">{review.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="inline-flex p-4 rounded-full bg-bg-elevated mb-4">
                  <Star className="h-10 w-10 text-text-muted" />
                </div>
                <p className="text-body-md text-text-muted mb-2">Nenhuma avaliação ainda</p>
                {user && hasValidTicket && !userReview && (
                  <p className="text-body-sm text-text-secondary mb-4">
                    Você confirmou presença. Seja o primeiro a avaliar!
                  </p>
                )}
                {user && hasValidTicket && !userReview && (
                  <form onSubmit={handleReviewSubmit} className="inline-block text-left p-4 bg-bg-elevated rounded-xl border border-border-subtle">
                    <div className="flex gap-1 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className="p-1 hover:scale-110 transition-transform"
                          aria-label={`${star} estrelas`}
                        >
                          <Star
                            className={`h-8 w-8 ${
                              star <= newReviewRating ? 'fill-amber-400 text-amber-400' : 'text-border-default'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={newReviewContent}
                      onChange={(e) => setNewReviewContent(e.target.value)}
                      placeholder="Conte como foi (opcional)"
                      rows={2}
                      className="w-full px-4 py-3 bg-bg-card border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary mb-3 resize-none"
                    />
                    <ShimmerButton type="submit" disabled={actionLoading} className="rounded-full px-5 py-2.5 text-body-sm">
                      Enviar Avaliação
                    </ShimmerButton>
                  </form>
                )}
                {(!user || !hasValidTicket) && (
                  <p className="text-body-sm text-text-muted">
                    Confirme presença no evento para poder avaliar.
                  </p>
                )}
              </div>
            )}
          </MagicCard>
        </BlurFade>

        {/* Comments */}
        <BlurFade delay={0.25} inView>
          <MagicCard
            gradientFrom="#FF3366"
            gradientTo="#ec4899"
            gradientOpacity={0.06}
            gradientSize={100}
            className="bg-bg-card border border-border-subtle rounded-card p-6 md:p-8 mb-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-heading-md font-semibold text-text-primary">
                Comentários ({event.comments?.length || 0})
              </h2>
            </div>

            {user && (
              <form onSubmit={handleCommentSubmit} className="mb-8">
                <div className="flex gap-4">
                  <div className="h-10 w-10 bg-gradient-brand rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-body-md font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Compartilhe sua opinião..."
                      rows={3}
                      className="w-full px-4 py-3 bg-bg-elevated border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent resize-none"
                    />
                    <div className="flex justify-end mt-2">
                      <ShimmerButton
                        type="submit"
                        disabled={!newComment.trim() || actionLoading}
                        className="rounded-full px-5 py-2.5 text-body-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Comentar
                      </ShimmerButton>
                    </div>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {event.comments && event.comments.length > 0 ? (
                event.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="flex gap-3 p-4 bg-bg-elevated rounded-xl border border-border-subtle hover:border-border-default transition-colors"
                  >
                    <div className="h-10 w-10 bg-bg-card rounded-full flex items-center justify-center flex-shrink-0 border border-border-subtle">
                      <span className="text-text-secondary text-body-md font-semibold">
                        {comment.user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-body-md text-text-primary">
                          {comment.user.name}
                        </span>
                        <span className="text-body-sm text-text-muted">
                          {new Date(comment.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-body-md text-text-secondary">{comment.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <div className="inline-flex p-4 rounded-full bg-bg-elevated mb-4">
                    <MessageCircle className="h-10 w-10 text-text-muted" />
                  </div>
                  <p className="text-body-md text-text-muted">Nenhum comentário ainda</p>
                </div>
              )}
            </div>
          </MagicCard>
        </BlurFade>
      </div>
    </div>
  );
};

export default EventDetails;
