'use client'

import { cn } from "@/utils/cn";

export function InteractiveHoverButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "group relative w-auto cursor-pointer overflow-hidden rounded-full border border-transparent p-2 px-6 text-center font-semibold",
        "bg-gradient-brand text-white shadow-btn-cta",
        "hover:brightness-110 transition-all duration-300",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100",
        className
      )}
      {...props}
    >
      <div className="relative flex items-center justify-center gap-2">
        <div className="absolute -left-3 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-white transition-all duration-300 group-hover:scale-[80]" />
        <span className="relative z-10 inline-block transition-all duration-300 group-hover:opacity-0">
          {children}
        </span>
      </div>
      <span className="absolute inset-0 z-10 flex items-center justify-center font-semibold text-neutral-900 opacity-0 transition-all duration-300 group-hover:opacity-100">
        {children}
      </span>
    </button>
  );
}
