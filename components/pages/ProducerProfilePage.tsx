'use client'

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, ExternalLink, User, Star } from 'lucide-react';
import { producerService, eventService } from '@/services/api';
import type { ApiProducerProfile, ApiEvent } from '@/services/api';
import EventCard from '@/components/Events/EventCard';
import { BlurFade } from '@/components/ui/blur-fade';
import { MagicCard } from '@/components/ui/magic-card';
import { Event, EventCategory } from '@/types';

const ProducerProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [producer, setProducer] = useState<ApiProducerProfile | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [profileRes, eventsRes] = await Promise.all([
          producerService.getProfile(id),
          eventService.getEvents({ created_by: id, approved: true, limit: 50 }),
        ]);
        setProducer(profileRes);

        const formattedEvents: Event[] = (eventsRes.events || []).map((e: ApiEvent) => ({
          id: e.id,
          title: e.title,
          description: e.description,
          image: e.image_url || undefined,
          date: e.date.split('T')[0],
          time: e.date.split('T')[1]?.split('+')[0] || '19:00',
          location: e.location,
          address: e.address || e.location,
          category: (e.category || '').toLowerCase() as EventCategory,
          price: e.valor ?? e.price ?? undefined,
          producer_id: e.created_by_id,
          producer: e.created_by
            ? { id: e.created_by.id, name: e.created_by.name, email: e.created_by.email, role: 'PRODUCER' as const, created_at: '', updated_at: '' }
            : undefined,
          status: e.approved ? 'APPROVED' : 'PENDING',
          created_at: e.created_at,
          updated_at: e.updated_at,
          attendees: Array(e.attendances_count || 0).fill(''),
          favorites: Array(e.favorites_count || 0).fill(''),
          comments: [],
          vip_list: e.vip_list || [],
          tags: Array.isArray(e.tags) ? e.tags : [],
          reviews_avg: e.reviews_avg,
          reviews_count: e.reviews_count,
          reviews_distribution: e.reviews_distribution,
        }));
        setEvents(formattedEvents);
      } catch {
        setProducer(null);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="animate-pulse max-w-content mx-auto px-4 py-8">
          <div className="h-8 w-32 bg-bg-card rounded mb-8" />
          <div className="flex gap-6 mb-8">
            <div className="h-24 w-24 rounded-full bg-bg-card" />
            <div className="flex-1">
              <div className="h-8 bg-bg-card rounded w-1/3 mb-2" />
              <div className="h-4 bg-bg-card rounded w-1/4 mb-4" />
              <div className="h-4 bg-bg-card rounded w-full" />
              <div className="h-4 bg-bg-card rounded w-3/4 mt-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-bg-card rounded-card" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!producer) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <BlurFade>
          <div className="text-center max-w-md">
            <div className="inline-flex p-4 rounded-full bg-bg-card mb-6">
              <User className="h-12 w-12 text-text-muted" />
            </div>
            <h1 className="text-heading-xl font-bold text-text-primary mb-4">Produtor não encontrado</h1>
            <p className="text-body-md text-text-secondary mb-8">
              O perfil que você procura não existe ou foi removido.
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 rounded-full bg-gradient-brand text-white font-semibold hover:brightness-110 transition-all"
            >
              Voltar ao Feed
            </button>
          </div>
        </BlurFade>
      </div>
    );
  }

  const avgRating =
    events.length > 0
      ? events.reduce((acc, e) => acc + (e.reviews_avg || 0) * (e.reviews_count || 0), 0) /
        Math.max(
          1,
          events.reduce((acc, e) => acc + (e.reviews_count || 0), 0)
        )
      : 0;
  const totalReviews = events.reduce((acc, e) => acc + (e.reviews_count || 0), 0);

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-text-secondary hover:text-text-primary mb-8 transition-colors"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Voltar</span>
        </button>

        <BlurFade>
          <MagicCard
            gradientFrom="#FF3366"
            gradientTo="#FF6B35"
            gradientOpacity={0.08}
            gradientSize={140}
            className="bg-bg-card border border-border-subtle rounded-card p-6 md:p-8 mb-8"
          >
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex-shrink-0">
                {producer.avatar_url ? (
                  <img
                    src={producer.avatar_url}
                    alt={producer.name}
                    className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-2 border-border-subtle"
                  />
                ) : (
                  <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-brand flex items-center justify-center border-2 border-border-subtle">
                    <span className="text-3xl md:text-4xl font-bold text-white">
                      {producer.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-heading-xl md:text-display-sm font-bold text-text-primary mb-1">
                  {producer.name}
                </h1>
                {producer.cidade && (
                  <div className="flex items-center gap-2 text-text-secondary mb-2">
                    <MapPin className="h-4 w-4 flex-shrink-0" />
                    <span>{producer.cidade}</span>
                  </div>
                )}
                {totalReviews > 0 && (
                  <div className="flex items-center gap-2 text-body-md mb-3">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium text-text-primary">
                      {avgRating.toFixed(1)}
                    </span>
                    <span className="text-text-muted">({totalReviews} avaliações)</span>
                  </div>
                )}
                {producer.bio && (
                  <p className="text-body-md text-text-secondary leading-relaxed whitespace-pre-wrap">
                    {producer.bio}
                  </p>
                )}
                {producer.links && producer.links.length > 0 && (
                  <div className="flex flex-wrap gap-3 mt-4">
                    {producer.links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bg-elevated border border-border-subtle text-text-primary hover:border-brand-primary/50 hover:bg-brand-primary/5 transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>{link.label}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </MagicCard>
        </BlurFade>

        <section>
          <h2 className="text-heading-md font-semibold text-text-primary mb-4">
            Eventos de {producer.name}
          </h2>
          {events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-bg-card rounded-card border border-border-subtle">
              <p className="text-body-md text-text-muted">Nenhum evento publicado ainda.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ProducerProfilePage;
