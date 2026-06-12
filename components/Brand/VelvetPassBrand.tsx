import React from 'react';
import Image from 'next/image';

interface VelvetPassBrandProps {
  variant?: 'horizontal' | 'stacked' | 'monogram' | 'header';
  height?: number;
  className?: string;
  light?: boolean;
}

const VARIANTS = {
  horizontal: {
    src: '/velvetpass-logo-horizontal.svg',
    naturalWidth: 720,
    naturalHeight: 180,
    defaultHeight: 40,
    alt: 'VelvetPass',
  },
  stacked: {
    src: '/velvetpass-wordmark.svg',
    naturalWidth: 520,
    naturalHeight: 130,
    defaultHeight: 72,
    alt: 'VelvetPass — Acesso ao que importa',
  },
  monogram: {
    src: '/velvetpass-monogram.svg',
    naturalWidth: 180,
    naturalHeight: 180,
    defaultHeight: 36,
    alt: 'VP',
  },
};

const VelvetPassBrand: React.FC<VelvetPassBrandProps> = ({
  variant = 'horizontal',
  height,
  className = '',
  light = false,
}) => {
  if (variant === 'header') {
    const monoH = height ?? 34;
    const monoW = monoH;

    return (
      <div className={`flex items-center gap-2.5 select-none ${className}`}>
        <Image
          src="/velvetpass-monogram.svg"
          alt="VP"
          width={monoW}
          height={monoH}
          priority
          style={{ height: monoH, width: monoW }}
          className="flex-shrink-0"
        />
        <div className="hidden sm:flex items-baseline gap-0 leading-none">
          <span
            className={`text-[1.35rem] font-semibold ${light ? 'text-white' : 'text-text-primary'}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            velvet
          </span>
          <span
            className={`text-[1.35rem] font-semibold italic ${light ? 'text-gold' : 'text-brand-primary'}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Pass
          </span>
        </div>
      </div>
    );
  }

  const config = VARIANTS[variant];
  const h = height ?? config.defaultHeight;
  const w = Math.round((config.naturalWidth / config.naturalHeight) * h);

  return (
    <Image
      src={config.src}
      alt={config.alt}
      width={w}
      height={h}
      className={className}
      priority={variant === 'horizontal'}
      style={{ height: h, width: w }}
    />
  );
};

export default VelvetPassBrand;
