'use client'

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Bookmark, MapPin, Calendar, Star } from 'lucide-react';
import { Event } from '@/types';
import { formatEventDate } from '@/utils/formatDate';
import { formatPrice, formatFreeEvent } from '@/utils/formatPrice';
import { useAuth } from '@/contexts/AuthContext';
import { useEventActions } from '@/hooks/useEventActions';
import { CATEGORY_LABELS, CATEGORY_COLORS } from '@/constants/categories';
import EventBadge from '@/components/ui/EventBadge';

interface EventCardProps {
  event: Event;
  variant?: 'standard' | 'featured';
  badge?: 'destaque' | 'vip' | 'esgotando' | 'exclusivo';
}

const getCategoryColor = (category: string): string =>
  CATEGORY_COLORS[category] || '#6B7280';

const getCategoryLabel = (category: string): string =>
  CATEGORY_LABELS[category] || category || 'Outros';

const EventCard: React.FC<EventCardProps> = ({ event, variant = 'standard', badge }) => {
  const [isFavorited, setIsFavorited] = useState(event.favorites?.includes('2') || false);
  const { user } = useAuth();
  const { toggleFavorite } = useEventActions();

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const next = await toggleFavorite(event.id, isFavorited);
      setIsFavorited(next);
    } catch {
      // handled by hook
    }
  };

  const displayPrice =
    event.price !== undefined && event.price > 0
      ? formatPrice(event.price)
      : formatFreeEvent();

  const isFeatured = variant === 'featured';
  const categoryColor = getCategoryColor(event.category);

  if (isFeatured) {
    return (
      <Link
        href={`/events/${event.id}`}
      className="group block rounded-sm overflow-hidden bg-[#0F0D10] border border-white/10
          transition-all duration-[400ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]
          hover:border-border-default hover:-translate-y-[3px] hover:shadow-velvet"
        style={{ '--card-glow': categoryColor } as React.CSSProperties}
      >
        <div className="relative aspect-[16/9] overflow-hidden">
          <img
            src={event.image}
            alt={event.title}
            className="w-full h-full object-cover transition-transform duration-[500ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-card-overlay" />

          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {badge && <EventBadge variant={badge} />}
            <span
              className="px-2.5 py-1 rounded-pill text-label-sm font-semibold uppercase tracking-wider text-white/90 w-fit"
              style={{
                backgroundColor: `${categoryColor}22`,
                border: `1px solid ${categoryColor}50`,
                backdropFilter: 'blur(8px)',
              }}
            >
              {getCategoryLabel(event.category)}
            </span>
          </div>

          <div className="absolute top-3 right-3">
            {user ? (
              <button
                onClick={handleFavorite}
                aria-label={isFavorited ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                className={`p-2 rounded-sm backdrop-blur-md transition-all duration-[400ms] ${
                  isFavorited
                    ? 'bg-brand-primary text-white'
                    : 'bg-black/50 text-white hover:bg-black/70'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
              </button>
            ) : null}
          </div>

          <div className="absolute bottom-3 right-3">
            <span className="px-2.5 py-1 rounded-pill bg-black/60 border border-gold/30 text-gold text-label-sm font-semibold backdrop-blur-sm">
              {displayPrice}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {event.reviews_count != null && event.reviews_count > 0 && (
            <div className="flex items-center gap-1 mb-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="text-text-secondary text-label font-medium">
                {(event.reviews_avg ?? 0).toFixed(1)}
              </span>
              <span className="text-text-muted text-label-sm">({event.reviews_count})</span>
            </div>
          )}
          <h3
            className="text-text-primary line-clamp-2 mb-3"
            style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: '0' }}
          >
            {event.title}
          </h3>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-body-sm text-text-muted">
              <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-brand-primary/60" />
              <span className="truncate">{formatEventDate(event.date, event.time)}</span>
            </div>
            <div className="flex items-center gap-2 text-body-sm text-text-muted">
              <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-brand-primary/60" />
              <span className="truncate">{event.location}</span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  /* ── Standard card — portrait, overlay layout ── */
  return (
    <Link
      href={`/events/${event.id}`}
      className="group block rounded-sm overflow-hidden bg-[#0F0D10] border border-white/10
        transition-all duration-[400ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]
        hover:border-border-default hover:-translate-y-[3px] hover:shadow-velvet"
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <img
          src={event.image}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-[500ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-card-overlay" />

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {badge && <EventBadge variant={badge} />}
          <span
            className="px-2.5 py-1 rounded-pill text-label-sm font-semibold uppercase tracking-wider text-white/90 w-fit"
            style={{
              backgroundColor: `${categoryColor}22`,
              border: `1px solid ${categoryColor}50`,
              backdropFilter: 'blur(8px)',
            }}
          >
            {getCategoryLabel(event.category)}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          {user ? (
            <button
              onClick={handleFavorite}
              aria-label={isFavorited ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              className={`p-2 rounded-sm backdrop-blur-md transition-all duration-[400ms] ${
                isFavorited
                  ? 'bg-brand-primary text-white'
                  : 'bg-black/45 text-white/90 hover:bg-black/65 hover:text-white'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
            </button>
          ) : (
            <span className="p-2 rounded-sm bg-black/45 text-brand-primary/90">
              <Bookmark className="h-4 w-4" />
            </span>
          )}
        </div>

        {/* Status badge */}
        {event.status === 'PENDING' && (
          <div className="absolute top-3 left-3 mt-7">
            <span className="px-2 py-0.5 rounded-pill bg-warning/90 text-black text-label-sm font-semibold uppercase">
              Pendente
            </span>
          </div>
        )}

        {/* Bottom info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3.5">
          {event.reviews_count != null && event.reviews_count > 0 && (
            <div className="flex items-center gap-1 mb-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="text-white/90 text-label-sm font-medium">
                {(event.reviews_avg ?? 0).toFixed(1)}
              </span>
            </div>
          )}
          <h3
            className="text-white line-clamp-2 mb-2"
            style={{ fontFamily: 'var(--font-display)', fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: '0' }}
          >
            {event.title}
          </h3>
          <div className="flex items-end justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-white/75 text-label-sm">
                <Calendar className="h-3 w-3 flex-shrink-0 opacity-70" />
                <span className="truncate">{formatEventDate(event.date, event.time)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-white/75 text-label-sm">
                <MapPin className="h-3 w-3 flex-shrink-0 opacity-70" />
                <span className="truncate">{event.location}</span>
              </div>
            </div>
            <span className="flex-shrink-0 px-2.5 py-1 rounded-pill bg-black/55 border border-gold/25 text-gold text-label-sm font-semibold backdrop-blur-sm">
              {displayPrice}
            </span>
          </div>
        </div>
      </div>

      <div className="px-3.5 py-2.5 flex items-center gap-2">
        {(() => {
          const initial = event.producer?.name?.charAt(0).toUpperCase() || 'P';
          const name = event.producer?.name || 'Produtor';
          const inner = (
            <>
              <div className="h-5 w-5 bg-velvet rounded-full border border-brand-primary/30 flex items-center justify-center flex-shrink-0">
                <span className="text-text-secondary text-[9px] font-bold">{initial}</span>
              </div>
              <span className="text-label text-text-muted truncate group-hover:text-text-secondary transition-colors duration-[400ms]">
                {name}
              </span>
            </>
          );
          return <div className="flex min-w-0 items-center gap-2">{inner}</div>;
        })()}
      </div>
    </Link>
  );
};

export default EventCard;
