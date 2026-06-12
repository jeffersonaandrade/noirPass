'use client'

import { useRef } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import type { HTMLMotionProps, UseInViewOptions } from 'framer-motion';

interface BlurFadeProps extends Omit<HTMLMotionProps<'div'>, 'variants'> {
  children: React.ReactNode;
  className?: string;
  variant?: {
    hidden: { y?: number; x?: number };
    visible: { y?: number; x?: number };
  };
  duration?: number;
  delay?: number;
  offset?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  inView?: boolean;
  inViewMargin?: UseInViewOptions['margin'];
  blur?: string;
}

export function BlurFade({
  children,
  className,
  variant,
  duration = 0.4,
  delay = 0,
  offset = 0,
  direction = 'down',
  inView: enableInView = false,
  inViewMargin = '-50px',
  blur = '0px',
  ...props
}: BlurFadeProps) {
  const ref = useRef(null);
  const inViewResult = useInView(ref, { once: true, margin: inViewMargin });
  const isInView = !enableInView || inViewResult;

  const axis = direction === 'left' || direction === 'right' ? 'x' : 'y';
  const offsetValue = direction === 'right' || direction === 'down' ? -offset : offset;

  const defaultVariants = {
    hidden: {
      [axis]: offsetValue,
      opacity: 0,
      filter: `blur(${blur})`,
    },
    visible: {
      [axis]: 0,
      opacity: 1,
      filter: 'blur(0px)',
    },
  };

  const combinedVariants = variant ?? defaultVariants;

  return (
    <AnimatePresence>
      <motion.div
        ref={ref}
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        exit="hidden"
        variants={combinedVariants}
        transition={{
          delay: 0.04 + delay,
          duration,
          ease: 'easeOut',
          filter: { duration },
        }}
        className={className}
        {...props}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
