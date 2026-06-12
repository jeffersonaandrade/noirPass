'use client'

import React from 'react';
import { ArrowRight, Crown, Gem, House, MapPin, Music, Sparkles, Ticket } from 'lucide-react';
import { CATEGORIES } from '@/constants/categories';

interface Location {
  id: string;
  name: string;
}

interface HomeSidebarProps {
  locations: Location[];
  selectedCategory: string;
  selectedLocation: string;
  onCategoryClick: (categoryId: string) => void;
  onLocationSelect: (locationId: string) => void;
}

const categoryIcons = [Music, Ticket, Gem, House, Sparkles];

const HomeSidebar: React.FC<HomeSidebarProps> = ({
  locations,
  selectedCategory,
  selectedLocation,
  onCategoryClick,
  onLocationSelect,
}) => {
  return (
    <aside className="hidden lg:block space-y-6 border-l border-white/10 pl-6">
      <div className="rounded-sm border border-white/10 bg-white/[0.025] p-5 shadow-velvet">
        <div className="mb-3 flex justify-center">
          <Crown className="h-6 w-6 text-gold" />
        </div>
        <div className="text-center">
          <span className="text-label-sm uppercase tracking-[0.22em] text-gold font-semibold">VelvetPass VIP</span>
          <p className="mt-2 text-body-sm text-text-secondary leading-relaxed">
            Acesso exclusivo aos melhores eventos e experiencias.
          </p>
          <button className="mt-4 rounded-sm bg-brand-primary px-6 py-2 text-label-sm font-semibold text-white shadow-btn-cta">
            Saiba mais
          </button>
        </div>
      </div>

      <div className="p-1">
        <h3 className="mb-4 text-label-sm font-semibold uppercase tracking-[0.24em] text-gold">Categorias</h3>
        <ul className="space-y-1">
          <li>
            <button
              type="button"
              onClick={() => onCategoryClick('all')}
              className={`flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left text-body-sm transition-colors duration-[400ms] ${
                selectedCategory === '' || selectedCategory === 'all'
                  ? 'bg-brand-primary/15 text-brand-primary font-medium'
                  : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
              }`}
            >
              <Sparkles className="h-4 w-4 text-gold/80" />
              Todos
            </button>
          </li>
          {CATEGORIES.slice(0, 5).map((cat, index) => {
            const Icon = categoryIcons[index] || Sparkles;
            return (
              <li key={cat.value}>
                <button
                  type="button"
                  onClick={() => onCategoryClick(cat.value)}
                  className={`flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left text-body-sm transition-colors duration-[400ms] ${
                    selectedCategory === cat.value
                      ? 'bg-brand-primary/15 text-brand-primary font-medium'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  <Icon className="h-4 w-4 text-gold/70" />
                  {cat.label}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left text-body-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              <ArrowRight className="h-4 w-4 text-gold/70" />
              Ver todas
            </button>
          </li>
        </ul>
      </div>

      <div className="p-1">
        <h3 className="mb-4 text-label-sm font-semibold uppercase tracking-[0.24em] text-gold">Cidades</h3>
        <ul className="space-y-1">
          {locations.filter((l) => l.id).slice(0, 5).map((loc) => (
            <li key={loc.id}>
              <button
                type="button"
                onClick={() => onLocationSelect(loc.id)}
                className={`flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left text-body-sm transition-colors duration-[400ms] ${
                  selectedLocation === loc.id
                    ? 'bg-brand-primary/15 text-brand-primary font-medium'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                }`}
              >
                <MapPin className="h-4 w-4 text-gold/70" />
                {loc.name}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left text-body-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              <ArrowRight className="h-4 w-4 text-gold/70" />
              Ver todas
            </button>
          </li>
        </ul>
      </div>
    </aside>
  );
};

export default HomeSidebar;
