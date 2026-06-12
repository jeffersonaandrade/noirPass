'use client'

import React from 'react';
import { X } from 'lucide-react';
import { FilterOptions } from '@/types';
import { CATEGORIES } from '@/constants/categories';
import { useTags } from '@/hooks/useTags';

interface EventFiltersProps {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  onClearFilters: () => void;
}

const EventFilters: React.FC<EventFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
}) => {
  const categories = CATEGORIES;
  const { tags: availableTags } = useTags();

  const handleFilterChange = (key: keyof FilterOptions, value: FilterOptions[keyof FilterOptions]) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const hasActiveFilters = Object.keys(filters).some(key => {
    const value = filters[key as keyof FilterOptions];
    return value !== undefined && value !== '';
  });

  const inputClass =
    'block w-full px-4 py-3 bg-bg-card border border-border-subtle rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent';
  const labelClass = 'block text-body-md font-medium text-text-secondary mb-2';

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-subtle p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-heading-md font-medium text-text-primary">Filtros</h3>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-1 text-body-md text-brand-primary hover:text-brand-secondary transition-colors"
          >
            <X className="h-4 w-4" />
            <span>Limpar</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className={labelClass}>Categoria</label>
          <select
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value || undefined)}
            className={inputClass}
          >
            <option value="">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Data inicial</label>
          <input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value || undefined)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Data final</label>
          <input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) => handleFilterChange('dateTo', e.target.value || undefined)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Preço máximo</label>
          <input
            type="number"
            placeholder="R$ 0,00"
            value={filters.priceMax || ''}
            onChange={(e) => handleFilterChange('priceMax', e.target.value ? Number(e.target.value) : undefined)}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tags</label>
          <input
            type="text"
            placeholder="open bar, pet friendly, 18+"
            value={filters.tags || ''}
            onChange={(e) => handleFilterChange('tags', e.target.value || undefined)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-6">
        <h4 className={labelClass}>Filtros rápidos</h4>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              const today = new Date().toISOString().split('T')[0];
              onFiltersChange({ ...filters, dateFrom: today });
            }}
            className="px-3.5 py-2 text-body-md bg-bg-elevated text-text-secondary rounded-full hover:bg-bg-card hover:text-text-primary border border-border-subtle transition-colors"
          >
            Hoje
          </button>
          <button
            onClick={() => {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              onFiltersChange({ ...filters, dateFrom: tomorrow.toISOString().split('T')[0] });
            }}
            className="px-3.5 py-2 text-body-md bg-bg-elevated text-text-secondary rounded-full hover:bg-bg-card hover:text-text-primary border border-border-subtle transition-colors"
          >
            Amanhã
          </button>
          <button
            onClick={() => {
              const weekend = new Date();
              const dayOfWeek = weekend.getDay();
              const daysUntilSaturday = 6 - dayOfWeek;
              weekend.setDate(weekend.getDate() + daysUntilSaturday);
              onFiltersChange({ ...filters, dateFrom: weekend.toISOString().split('T')[0] });
            }}
            className="px-3.5 py-2 text-body-md bg-bg-elevated text-text-secondary rounded-full hover:bg-bg-card hover:text-text-primary border border-border-subtle transition-colors"
          >
            Este fim de semana
          </button>
          <button
            onClick={() => onFiltersChange({ ...filters, priceMax: 0 })}
            className="px-3.5 py-2 text-body-md bg-bg-elevated text-text-secondary rounded-full hover:bg-bg-card hover:text-text-primary border border-border-subtle transition-colors"
          >
            Gratuitos
          </button>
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
                  onFiltersChange({
                    ...filters,
                    tags: next.length > 0 ? next.join(',') : undefined,
                  });
                }}
                className={`px-3.5 py-2 text-body-md rounded-full transition-colors ${
                  isSelected
                    ? 'bg-brand-primary text-white'
                    : 'bg-bg-elevated text-text-secondary hover:bg-bg-card hover:text-text-primary border border-border-subtle'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EventFilters;
