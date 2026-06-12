'use client'

import React, { type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { cn } from '@/utils/cn';

export interface ShimmerButtonProps extends ComponentPropsWithoutRef<'button'> {
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  (
    {
      shimmerColor = 'rgba(255,255,255,0.55)',
      shimmerSize = '0.05em',
      shimmerDuration = '3.5s',
      borderRadius = '100px',
      background = 'linear-gradient(135deg, #AE3E72 0%, #C9A96E 100%)',
      className,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        style={
          {
            '--spread': '90deg',
            '--shimmer-color': shimmerColor,
            '--radius': borderRadius,
            '--speed': shimmerDuration,
            '--cut': shimmerSize,
            '--bg': background,
          } as CSSProperties
        }
        className={cn(
          'group relative z-0 flex cursor-pointer items-center justify-center overflow-hidden rounded-[var(--radius)] border border-white/20 px-6 py-3 whitespace-nowrap text-white [background:var(--bg)]',
          'transform-gpu transition-transform duration-300 ease-in-out active:translate-y-px',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
          className
        )}
        ref={ref}
        {...props}
      >
        <div
          className={cn(
            '-z-30 blur-[2px]',
            '[container-type:size] absolute inset-0 overflow-visible'
          )}
        >
          <div className="animate-shimmer-slide absolute inset-0 aspect-square h-[100cqh] [mask:none]">
            <div
              className="animate-spin-around absolute -inset-full w-auto rotate-0"
              style={{
                background: `conic-gradient(from calc(270deg - (var(--spread) * 0.5)), transparent 0, var(--shimmer-color) var(--spread), transparent var(--spread))`,
              }}
            />
          </div>
        </div>
        {children}
        <div
          className={cn(
            'absolute inset-0 size-full rounded-2xl px-4 py-1.5 text-sm font-medium shadow-[inset_0_-8px_10px_rgba(255,255,255,0.07)]',
            'transform-gpu transition-all duration-[400ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]',
            'group-hover:shadow-[inset_0_-6px_10px_rgba(255,255,255,0.14)]',
            'group-active:shadow-[inset_0_-10px_10px_rgba(255,255,255,0.18)]'
          )}
        />
        <div
          className={cn(
            'absolute [inset:var(--cut)] -z-20 rounded-[var(--radius)] [background:var(--bg)]'
          )}
        />
      </button>
    );
  }
);

ShimmerButton.displayName = 'ShimmerButton';
