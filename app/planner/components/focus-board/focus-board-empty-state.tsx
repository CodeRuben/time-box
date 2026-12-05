"use client";

import type { ReactNode } from "react";

interface FocusBoardEmptyStateProps {
  children: ReactNode;
}

export function FocusBoardEmptyState({ children }: FocusBoardEmptyStateProps) {
  return (
    <section
      aria-label="Focus list empty"
      className="flex min-h-0 flex-1 flex-col gap-2.5"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 py-10 sm:py-14">
        <div className="max-w-[15rem] space-y-1.5 text-center">
          <p className="text-[15px] font-medium tracking-tight text-foreground/90">
            Start your focus list
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Add a focus item to get started.
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}
