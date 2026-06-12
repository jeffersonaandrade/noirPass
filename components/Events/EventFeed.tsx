'use client'

import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, X, RefreshCw, Calendar } from 'lucide-react';
import EventCard from './EventCard';
import EventFilters from './EventFilters';
import { BlurFade } from '../ui/blur-fade';
import { ShimmerButton } from '../ui/shimmer-button';
import { FilterOptions } from '@/types';
import { useEvents } from '@/hooks/useEvents';
import { useTags } from '@/hooks/useTags';

const EventFeed: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({});
  const [showFilters, setShowFilters] = useState(false);

  const combinedFilters = useMemo(
    () => ({
      ...filters,
      ...(searchTerm && { search: searchTerm }),
    }),
    [filters, searchTerm]
  );

  const { events, loading, error } = useEvents(combinedFilters);
  const { tags: availableTags } = useTags();

  const clearFilters = () => {
    setFilters({});
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-bg-card aspect-[3/4] rounded-card" />
                <div className="mt-4 h-4 bg-bg-card rounded w-3/4" />
                <div className="mt-2 h-4 bg-bg-card rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="relative mb-6">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-text-muted" />
            </div>
            <input
              type="text"
              placeholder="Buscar eventos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-12 pr-12 py-3.5 bg-bg-card border border-border-subtle rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowFilters(!showFilters)}
              aria-label={showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
              aria-expanded={showFilters}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-body-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary ${
                showFilters
                  ? 'bg-gradient-brand text-white shadow-btn-cta'
                  : 'bg-bg-card text-text-secondary border border-border-subtle hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filtros</span>
              {Object.keys(filters).length > 0 && (
                <span className="bg-white/20 text-white text-xs rounded-full px-2 py-0.5">
                  {Object.keys(filters).length}
                </span>
              )}
            </button>
            <span className="text-body-md text-text-muted">{events.length} eventos</span>
          </div>

          {/* Quick tag filters - sempre visível, múltipla seleção, tags do banco */}
          {availableTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {availableTags.map((tag) => {
              const currentTags = (filters.tags || '')
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean);
              const isSelected = currentTags.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => {
                    const next = isSelected
                      ? currentTags.filter((t) => t !== tag)
                      : [...currentTags, tag];
                    setFilters((prev) => ({
                      ...prev,
                      tags: next.length > 0 ? next.join(',') : undefined,
                    }));
                  }}
                  className={`px-3 py-1.5 rounded-full text-body-sm font-medium transition-colors ${
                    isSelected
                      ? 'bg-brand-primary text-white'
                      : 'bg-bg-card text-text-secondary border border-border-subtle hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          )}

          {showFilters && (
            <div className="mt-6 p-4 bg-bg-card rounded-xl border border-border-subtle">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-body-md font-semibold text-text-primary">Filtros</h3>
                {(searchTerm || Object.keys(filters).length > 0) && (
                  <button
                    onClick={clearFilters}
                    className="text-body-md font-medium text-brand-primary hover:text-brand-secondary transition-colors"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <EventFilters
                filters={filters}
                onFiltersChange={setFilters}
                onClearFilters={clearFilters}
              />
            </div>
          )}
        </div>

        {error && (
          <div className="text-center py-16 px-4">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-error/10 rounded-full mb-6">
              <RefreshCw className="h-10 w-10 text-error" />
            </div>
            <h3 className="text-heading-lg font-semibold text-text-primary mb-2">
              Erro ao carregar eventos
            </h3>
            <p className="text-text-secondary mb-6 max-w-md mx-auto">{error}</p>
            <ShimmerButton
              onClick={() => window.location.reload()}
              background="rgb(239 68 68)"
              className="inline-flex items-center gap-2"
            >
              <RefreshCw className="h-5 w-5" />
              <span>Tentar novamente</span>
            </ShimmerButton>
          </div>
        )}

        {!error && events.length === 0 && !loading ? (
          <div className="text-center py-16 px-4">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-bg-card rounded-full mb-6">
              <Calendar className="h-12 w-12 text-text-muted" />
            </div>
            <h3 className="text-heading-lg font-semibold text-text-primary mb-2">
              Nenhum evento encontrado
            </h3>
            <p className="text-text-secondary mb-6 max-w-md mx-auto">
              Não encontramos eventos com esses critérios. Que tal experimentar outras categorias ou
              datas?
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <ShimmerButton onClick={clearFilters} background="rgb(255 51 102)">
                Limpar filtros
              </ShimmerButton>
              <button
                onClick={() => setShowFilters(true)}
                className="px-6 py-3 border border-border-default text-text-secondary rounded-lg font-medium hover:bg-bg-elevated hover:text-text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Ver todas as categorias
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {events.map((event, index) => (
              <BlurFade
                key={event.id}
                inView
                inViewMargin="-30px"
                delay={index * 0.05}
                duration={0.4}
              >
                <EventCard event={event} />
              </BlurFade>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventFeed;
