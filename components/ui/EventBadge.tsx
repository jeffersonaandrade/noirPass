import React from 'react';

interface EventBadgeProps {
  variant: 'vip' | 'esgotando' | 'destaque' | 'exclusivo';
  className?: string;
}

const BADGE_CONFIG = {
  vip: {
    label: 'VIP',
    icon: '◆',
    style: {
      background: 'rgba(107, 45, 79, 0.85)',
      border: '1px solid rgba(201, 169, 110, 0.55)',
      color: '#C9A96E',
    },
  },
  esgotando: {
    label: 'Esgotando',
    icon: null,
    style: {
      background: 'rgba(174, 62, 114, 0.12)',
      border: '1px solid rgba(174, 62, 114, 0.45)',
      color: '#AE3E72',
    },
    dot: true,
  },
  destaque: {
    label: 'Destaque',
    icon: '★',
    style: {
      background: 'rgba(201, 169, 110, 0.10)',
      border: '1px solid rgba(201, 169, 110, 0.40)',
      color: '#C9A96E',
    },
  },
  exclusivo: {
    label: 'Exclusivo',
    icon: '◈',
    style: {
      background: 'rgba(107, 45, 79, 0.18)',
      border: '1px solid rgba(107, 45, 79, 0.55)',
      color: '#D4A0BB',
    },
  },
};

const EventBadge: React.FC<EventBadgeProps> = ({ variant, className = '' }) => {
  const config = BADGE_CONFIG[variant];
  const hasDot = 'dot' in config && config.dot;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm ${className}`}
      style={config.style}
    >
      {hasDot && (
        <span
          className="h-1.5 w-1.5 rounded-full animate-pulse-soft"
          style={{ background: '#AE3E72' }}
        />
      )}
      {config.icon && !hasDot && (
        <span className="text-[10px] leading-none">{config.icon}</span>
      )}
      {config.label}
    </span>
  );
};

export default EventBadge;
