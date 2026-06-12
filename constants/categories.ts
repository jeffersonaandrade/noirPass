import { EventCategory } from '../types';

export const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'arte', label: 'Arte' },
  { value: 'cinema', label: 'Cinema' },
  { value: 'design', label: 'Design' },
  { value: 'esportes', label: 'Esportes' },
  { value: 'gastronomia', label: 'Gastronomia' },
  { value: 'musica', label: 'Música' },
  { value: 'negocios', label: 'Negócios' },
  { value: 'tecnologia', label: 'Tecnologia' },
];

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label])
);

export const CATEGORY_COLORS: Record<string, string> = {
  arte: '#ec4899',
  cinema: '#8B5CF6',
  design: '#06b6d4',
  esportes: '#3B82F6',
  gastronomia: '#f59e0b',
  musica: '#FF3366',
  negocios: '#6366f1',
  tecnologia: '#22C55E',
};
