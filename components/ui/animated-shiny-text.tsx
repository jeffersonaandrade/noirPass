'use client'

import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type FC,
} from "react";

import { cn } from "@/utils/cn";

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<"span"> {
  shimmerWidth?: number;
}

export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth = 120,
  ...props
}) => {
  return (
    <span
      style={
        {
          "--shiny-width": `${shimmerWidth}px`,
        } as CSSProperties
      }
      className={cn(
        "text-transparent bg-clip-text bg-no-repeat [background-size:var(--shiny-width)_100%] [background-position:0_0] animate-shiny-text",
        "bg-gradient-to-r from-text-secondary via-white via-50% to-text-secondary",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
