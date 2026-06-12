'use client'

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Search, TrendingUp, Sparkles, ChevronRight, ChevronLeft, MapPin, SlidersHorizontal, X, Calendar, ArrowRight, Bookmark } from 'lucide-react';
import EventCard from '@/components/Events/EventCard';
import ApiErrorState from '@/components/ui/ApiErrorState';
import { BlurFade } from '@/components/ui/blur-fade';
import { AnimatedShinyText } from '@/components/ui/animated-shiny-text';
import { useEvents } from '@/hooks/useEvents';
import { useTags } from '@/hooks/useTags';
import { useAuth } from '@/contexts/AuthContext';
import { useEventActions } from '@/hooks/useEventActions';
import { FilterOptions, Event } from '@/types';
import { CATEGORIES } from '@/constants/categories';
import { formatEventDate } from '@/utils/formatDate';
import { formatPrice, formatFreeEvent } from '@/utils/formatPrice';
import HomeSidebar from '@/components/Home/HomeSidebar';

export const HOME_LOCATIONS = [
  { id: '', name: 'Todas as cidades' },
  { id: 'Salvador', name: 'Salvador' },
  { id: 'São Paulo', name: 'São Paulo' },
  { id: 'Rio de Janeiro', name: 'Rio de Janeiro' },
  { id: 'Belo Horizonte', name: 'Belo Horizonte' },
  { id: 'Recife', name: 'Recife' },
  { id: 'Fortaleza', name: 'Fortaleza' },
  { id: 'Curitiba', name: 'Curitiba' },
];

/* ── EventSpotlight — hero full-bleed com o primeiro evento ── */
const EventSpotlight: React.FC<{ event: Event }> = ({ event }) => {
  const { user } = useAuth();
  const { toggleFavorite } = useEventActions();
  const [isFavorited, setIsFavorited] = useState(event.favorites?.includes('2') || false);
  const [saving, setSaving] = useState(false);

  const displayPrice =
    event.price !== undefined && event.price > 0
      ? formatPrice(event.price)
      : formatFreeEvent();

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const next = await toggleFavorite(event.id, isFavorited);
      setIsFavorited(next);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="relative w-full overflow-hidden border-b border-white/10 md:mx-auto md:mt-5 md:max-w-content md:rounded-sm md:border"
      style={{ height: 'clamp(520px, 70vh, 560px)' }}
    >
      <img
        src={event.image || '/event-placeholder.svg'}
        alt={event.title}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ objectPosition: 'center 30%' }}
      />

      <div className="absolute inset-0 bg-gradient-spotlight-overlay" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,rgba(174,62,114,0.34),transparent_32%)]" />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundSize: '128px',
        }}
      />

      <div className="absolute inset-0 z-10 flex flex-col justify-end pb-8 pt-24 sm:pb-12">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div style={{ animation: 'velvet-reveal 0.6s cubic-bezier(0.25, 0.1, 0.25, 1) forwards' }}>
            <p className="text-label-sm uppercase tracking-[0.2em] text-gold font-semibold mb-3">
              Evento em destaque
            </p>

            <h1
              className="mb-4 max-w-3xl pl-1 text-[2.45rem] text-text-primary sm:pl-0 sm:text-[4.75rem]"
              style={{
                fontFamily: 'var(--font-display)',
                lineHeight: 1.06,
                letterSpacing: '0',
                fontWeight: 600,
              }}
            >
              {event.title}
            </h1>

            <div className="mb-6 flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.18em] text-white/80 sm:text-label">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-gold/80" />
                {formatEventDate(event.date, event.time)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-gold/80" />
                {event.location}
              </span>
              <span className="text-gold font-medium">{displayPrice}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/events/${event.id}`}>
                <button className="inline-flex items-center gap-2 rounded-sm bg-brand-primary px-5 py-3 text-body-md font-semibold text-white shadow-btn-cta transition-all duration-[400ms] hover:bg-brand-primary/90 active:scale-[0.97] sm:px-6">
                  Ver ingressos
                  <ArrowRight className="h-4 w-4" />
                </button>
              </Link>
              {user ? (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-sm border border-brand-primary/50 px-5 py-3 text-body-md font-semibold text-white/90 transition-all duration-[400ms] hover:bg-white/10 disabled:opacity-50 sm:px-6"
                >
                  <Bookmark className={`h-4 w-4 ${isFavorited ? 'fill-brand-primary text-brand-primary' : ''}`} />
                  {isFavorited ? 'Salvo' : 'Salvar evento'}
                </button>
              ) : (
                <Link href="/login">
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-sm border border-brand-primary/50 px-5 py-3 text-body-md font-semibold text-white/90 transition-all duration-[400ms] hover:bg-white/10 sm:px-6"
                  >
                    <Bookmark className="h-4 w-4" />
                    Salvar evento
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ── BrandHero — exibido quando não há eventos ── */
const BrandHero: React.FC<{ onSearch: (e: React.FormEvent) => void; searchTerm: string; setSearchTerm: (v: string) => void }> = ({
  onSearch, searchTerm, setSearchTerm,
}) => (
  <section className="relative overflow-hidden bg-mesh-hero py-24 sm:py-32 -mt-16 pt-32">
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.025]"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        backgroundSize: '128px',
      }}
    />
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-bg-primary to-transparent" />

    <div className="relative max-w-content mx-auto px-4 sm:px-6 lg:px-8 text-center">
      <BlurFade delay={0.08} duration={0.5}>
        <p className="text-label uppercase tracking-[0.12em] text-brand-primary font-semibold mb-5">
          Experiências que marcam
        </p>
        <h1
          className="text-text-primary mb-5 mx-auto"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.5rem, 6vw, 5rem)',
            lineHeight: 1.05,
            letterSpacing: '0',
            fontWeight: 600,
            maxWidth: '14ch',
          }}
        >
          Descubra o que está acontecendo.
        </h1>
        <p className="text-body-lg max-w-lg mx-auto mb-10">
          <AnimatedShinyText shimmerWidth={160} className="text-text-secondary">
            Shows, festivais e experiências únicas — todos numa plataforma só.
          </AnimatedShinyText>
        </p>

        <form onSubmit={onSearch} className="max-w-xl mx-auto">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted group-focus-within:text-brand-primary transition-colors duration-[400ms] pointer-events-none z-10" />
            <input
              type="text"
              placeholder="Buscar eventos, artistas, locais..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-[5.5rem] py-4 rounded-xl text-text-primary placeholder:text-text-muted text-body-lg
                bg-white/5 backdrop-blur-md border border-border-glass
                focus:outline-none focus:border-brand-primary/40 focus:bg-white/6
                transition-all duration-[400ms]"
              style={{ boxShadow: 'var(--shadow-glass)' }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = 'var(--shadow-search-focus)'; }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'var(--shadow-glass)'; }}
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 bg-gradient-brand text-white rounded-lg font-semibold text-body-md shadow-btn-cta hover:brightness-110 transition-all duration-[400ms] active:scale-[0.97]"
            >
              Buscar
            </button>
          </div>
        </form>
      </BlurFade>
    </div>
  </section>
);

const HomePage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [filters, setFilters] = useState<FilterOptions>({});
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isTagsOpen, setIsTagsOpen] = useState(false);
  const locationRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const eventsPerPage = 12;

  const { events, loading, error, loadEvents } = useEvents(filters);
  const { tags: availableTags } = useTags();

  const categories = [
    { id: 'all', name: 'Todos', icon: Sparkles },
    ...CATEGORIES.map((c) => ({ id: c.value, name: c.label, icon: TrendingUp })),
  ];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(e.target as Node)) setIsLocationOpen(false);
      if (tagsRef.current && !tagsRef.current.contains(e.target as Node)) setIsTagsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ ...filters, search: searchTerm || undefined });
    setShowAllEvents(true);
    setCurrentPage(1);
  };

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setCurrentPage(1);
    if (categoryId === 'all') {
      const { category: _category, ...rest } = filters;
      setFilters(rest);
    } else {
      setFilters({ ...filters, category: categoryId as FilterOptions['category'] });
    }
  };

  const handleLocationSelect = (locationId: string) => {
    setSelectedLocation(locationId);
    setIsLocationOpen(false);
    setCurrentPage(1);
    const { location: _location, ...rest } = filters;
    setFilters(locationId ? { ...rest, location: locationId } : rest);
  };

  const handleTagToggle = (tag: string) => {
    setCurrentPage(1);
    const current = (filters.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    const next = current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag];
    setFilters((prev) => ({ ...prev, tags: next.length > 0 ? next.join(',') : undefined }));
  };

  const handleShowAll = () => {
    setShowAllEvents(true);
    setCurrentPage(1);
    setTimeout(() => window.scrollTo({ top: 400, behavior: 'smooth' }), 100);
  };

  const approvedEvents = events.filter((e) => e.status === 'APPROVED');
  const spotlightEvent = approvedEvents[0] ?? null;

  const remainingEvents = approvedEvents.slice(1);
  const eventsByDate = [...remainingEvents].sort((a, b) =>
    new Date(`${a.date}T${a.time || '00:00'}`).getTime() - new Date(`${b.date}T${b.time || '00:00'}`).getTime()
  );
  const thisWeekEvents = eventsByDate.slice(0, 4);
  const bentoEvents = eventsByDate.slice(4, 9);
  const upcomingEvents = eventsByDate.slice(9, 21);
  const totalPages = Math.ceil(eventsByDate.length / eventsPerPage);
  const startIndex = (currentPage - 1) * eventsPerPage;
  const paginatedEvents = eventsByDate.slice(startIndex, startIndex + eventsPerPage);

  const activeTagsCount = (filters.tags || '').split(',').filter(Boolean).length;
  const locationLabel = HOME_LOCATIONS.find((l) => l.id === selectedLocation)?.name || 'Cidade';

  const renderFilterBar = () => (
    <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide mb-6">
      {categories.map((category) => {
        const isActive =
          selectedCategory === category.id || (selectedCategory === '' && category.id === 'all');
        return (
          <button
            key={category.id}
            onClick={() => handleCategoryClick(category.id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill font-medium text-label whitespace-nowrap transition-all duration-[400ms] flex-shrink-0 ${
              isActive
                ? 'bg-brand-primary text-white shadow-btn-cta'
                : 'bg-bg-elevated text-text-secondary border border-border-subtle hover:border-border-default hover:text-text-primary'
            }`}
          >
            <category.icon className="h-3.5 w-3.5 flex-shrink-0" />
            <span>{category.name}</span>
          </button>
        );
      })}

      <div className="h-4 w-px bg-border-subtle flex-shrink-0 mx-1" />

      <div ref={locationRef} className="relative flex-shrink-0">
        <button
          onClick={() => setIsLocationOpen((o) => !o)}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill font-medium text-label whitespace-nowrap transition-all duration-[400ms] border ${
            selectedLocation
              ? 'bg-brand-primary/15 text-brand-primary border-border-brand'
              : 'bg-bg-elevated text-text-secondary border-border-subtle hover:border-border-default hover:text-text-primary'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
          <span>{selectedLocation ? locationLabel : 'Cidade'}</span>
          {selectedLocation && (
            <span role="button" onClick={(e) => { e.stopPropagation(); handleLocationSelect(''); }}>
              <X className="h-3 w-3 ml-0.5 hover:text-text-primary" />
            </span>
          )}
        </button>
        {isLocationOpen && (
          <div className="absolute top-full mt-2 left-0 w-48 bg-bg-card border border-border-subtle rounded-xl shadow-modal py-1.5 z-50">
            {HOME_LOCATIONS.map((loc) => (
              <button
                key={loc.id || 'all'}
                onClick={() => handleLocationSelect(loc.id)}
                className={`w-full text-left px-4 py-2.5 text-body-sm transition-colors ${
                  selectedLocation === loc.id
                    ? 'text-brand-primary bg-brand-primary/10'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                }`}
              >
                {loc.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {availableTags.length > 0 && (
        <div ref={tagsRef} className="relative flex-shrink-0">
          <button
            onClick={() => setIsTagsOpen((o) => !o)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill font-medium text-label whitespace-nowrap transition-all duration-[400ms] border ${
              activeTagsCount > 0
                ? 'bg-brand-primary/15 text-brand-primary border-border-brand'
                : 'bg-bg-elevated text-text-secondary border-border-subtle hover:border-border-default hover:text-text-primary'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 flex-shrink-0" />
            <span>Filtros{activeTagsCount > 0 ? ` (${activeTagsCount})` : ''}</span>
          </button>
          {isTagsOpen && (
            <div className="absolute top-full mt-2 left-0 w-56 bg-bg-card border border-border-subtle rounded-xl shadow-modal p-3 z-50">
              <p className="text-label text-text-muted uppercase tracking-wider mb-2 px-1">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {availableTags.map((tag) => {
                  const current = (filters.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
                  const isSelected = current.includes(tag);
                  return (
                    <button
                      key={tag}
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1.5 rounded-pill text-label font-medium transition-all duration-[400ms] ${
                        isSelected
                          ? 'bg-brand-primary/20 text-brand-primary border border-border-brand'
                          : 'bg-bg-elevated text-text-secondary border border-border-subtle hover:text-text-primary'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const getEventBadge = (event: Event, isFirst = false): 'destaque' | 'vip' | undefined => {
    if (isFirst) return 'destaque';
    if (event.price !== undefined && event.price > 100) return 'vip';
    return undefined;
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20 md:pb-0">
      {spotlightEvent ? (
        <EventSpotlight event={spotlightEvent} />
      ) : (
        <BrandHero onSearch={handleSearch} searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      )}

      <div className="max-w-content mx-auto border-white/10 px-4 py-7 sm:px-6 lg:grid lg:grid-cols-[1fr_220px] lg:gap-6 lg:border-x lg:px-8">
        <div className="min-w-0">
            <div className="sticky top-16 z-30 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:static bg-bg-primary/97 backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none border-b border-border-subtle lg:border-none mb-2 lg:mb-0">
              {renderFilterBar()}
            </div>

            {loading && events.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="rounded-card overflow-hidden bg-bg-card border border-border-subtle">
                    <div className="aspect-[4/5] bg-bg-elevated animate-pulse-soft" />
                  </div>
                ))}
              </div>
            ) : loading && events.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="rounded-card overflow-hidden bg-bg-card border border-border-subtle">
                    <div className="aspect-[4/5] bg-bg-elevated animate-pulse-soft" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="mt-6">
                <ApiErrorState onRetry={() => loadEvents()} />
              </div>
            ) : !showAllEvents ? (
              <>
                {thisWeekEvents.length > 0 && (
                  <section className="mb-12 mt-4">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <p className="text-label-sm font-semibold uppercase tracking-[0.24em] text-gold">Eventos em destaque</p>
                      </div>
                      <button onClick={handleShowAll} className="flex items-center gap-1 text-brand-primary font-medium text-body-md">
                        Ver todos <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
                      {thisWeekEvents.map((event, index) => (
                        <div key={event.id} className="flex-shrink-0 w-[72vw] sm:w-auto">
                          <BlurFade delay={index * 0.07} inView inViewMargin="-20px">
                            <EventCard event={event} badge={getEventBadge(event, index === 0)} />
                          </BlurFade>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {bentoEvents.length > 0 && (
                  <section className="mb-12">
                    <div className="mb-5 flex items-center justify-between">
                      <p className="text-label-sm font-semibold uppercase tracking-[0.24em] text-gold">Este fim de semana</p>
                      <button onClick={handleShowAll} className="flex items-center gap-1 text-text-muted hover:text-text-secondary font-medium text-body-md">
                        Ver todos <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    {bentoEvents.length >= 3 ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <BlurFade delay={0.05} inView inViewMargin="-20px">
                          <EventCard event={bentoEvents[0]} badge="destaque" />
                        </BlurFade>
                        <>
                          {bentoEvents.slice(1, 5).map((event, index) => (
                            <BlurFade key={event.id} delay={(index + 1) * 0.08} inView inViewMargin="-20px">
                              <EventCard event={event} badge={getEventBadge(event)} />
                            </BlurFade>
                          ))}
                        </>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {bentoEvents.map((event, index) => (
                          <BlurFade key={event.id} delay={index * 0.08} inView inViewMargin="-20px">
                            <EventCard event={event} variant="featured" badge={index === 0 ? 'destaque' : getEventBadge(event)} />
                          </BlurFade>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {upcomingEvents.length > 0 && (
                  <section>
                    <div className="flex items-center justify-between mb-5">
                      <h2 className="text-text-primary font-display text-heading-xl font-semibold">Próximos Eventos</h2>
                      <button onClick={handleShowAll} className="flex items-center gap-1 text-text-muted hover:text-text-secondary font-medium text-body-md">
                        Ver todos <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {upcomingEvents.map((event, index) => (
                        <BlurFade key={event.id} delay={index * 0.04} inView inViewMargin="-20px">
                          <EventCard event={event} badge={getEventBadge(event)} />
                        </BlurFade>
                      ))}
                    </div>
                  </section>
                )}

                {approvedEvents.length === 0 && (
                  <div className="flex flex-col items-center py-20 text-center">
                    <Search className="h-10 w-10 text-text-muted mb-4" />
                    <h3 className="text-heading-lg font-semibold text-text-primary mb-2">Nenhum evento encontrado</h3>
                    <p className="text-body-md text-text-muted max-w-sm">Tente ajustar seus filtros ou buscar por outros termos</p>
                  </div>
                )}
              </>
            ) : (
              <section className="mt-4">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-text-primary font-display text-heading-xl font-semibold">Todos os Eventos</h2>
                    <p className="text-body-sm text-text-muted mt-0.5">
                      {startIndex + 1}-{Math.min(startIndex + eventsPerPage, eventsByDate.length)} de {eventsByDate.length}
                    </p>
                  </div>
                  <button onClick={() => setShowAllEvents(false)} className="flex items-center gap-1 text-text-secondary font-medium text-body-md">
                    <ChevronLeft className="h-4 w-4" /> Voltar
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                  {paginatedEvents.map((event, index) => (
                    <BlurFade key={event.id} delay={index * 0.03} inView inViewMargin="-20px">
                      <EventCard event={event} badge={getEventBadge(event)} />
                    </BlurFade>
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => { setCurrentPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 400, behavior: 'smooth' }); }}
                      disabled={currentPage === 1}
                      className="flex items-center gap-1 px-4 py-2 border border-border-default rounded-lg text-body-md text-text-secondary hover:bg-bg-elevated disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Anterior
                    </button>
                    <button
                      onClick={() => { setCurrentPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 400, behavior: 'smooth' }); }}
                      disabled={currentPage === totalPages}
                      className="flex items-center gap-1 px-4 py-2 border border-border-default rounded-lg text-body-md text-text-secondary hover:bg-bg-elevated disabled:opacity-40"
                    >
                      Próxima <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>

        <HomeSidebar
          locations={HOME_LOCATIONS}
          selectedCategory={selectedCategory}
          selectedLocation={selectedLocation}
          onCategoryClick={handleCategoryClick}
          onLocationSelect={handleLocationSelect}
        />
      </div>
    </div>
  );
};

export default HomePage;
