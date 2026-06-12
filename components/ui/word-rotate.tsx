'use client'

"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/utils/cn";

const defaultMotionProps = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: { duration: 0.35, ease: "easeOut" as const },
};

interface WordRotateProps {
  words: string[];
  duration?: number;
  className?: string;
  motionProps?: Partial<typeof defaultMotionProps>;
}

export function WordRotate({
  words,
  duration = 2500,
  motionProps = defaultMotionProps,
  className,
}: WordRotateProps) {
  const props = { ...defaultMotionProps, ...motionProps };
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, duration);
    return () => clearInterval(interval);
  }, [words.length, duration]);

  return (
    <span className="inline-block overflow-hidden py-2">
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={props.initial}
          animate={props.animate}
          exit={props.exit}
          transition={props.transition}
          className={cn("inline-block", className)}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
