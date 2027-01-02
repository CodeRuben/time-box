"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JOURNAL_PRESSABLE } from "./journal-pressable";

export const CARD_PAGE_SIZE_OPTIONS = [5, 10, 15] as const;
export type CardPageSize = (typeof CARD_PAGE_SIZE_OPTIONS)[number];

interface BookListPaginationFooterProps {
  firstVisible: number;
  lastVisible: number;
  totalCount: number;
  currentPage: number;
  pageCount: number;
  pageSize: CardPageSize;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: CardPageSize) => void;
  perPageLabel: string;
  prevLabel: string;
  nextLabel: string;
  className?: string;
}

export function BookListPaginationFooter({
  firstVisible,
  lastVisible,
  totalCount,
  currentPage,
  pageCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
  perPageLabel,
  prevLabel,
  nextLabel,
  className,
}: BookListPaginationFooterProps) {
  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 font-mono text-xs text-muted-foreground",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          {String(firstVisible).padStart(2, "0")}–
          {String(lastVisible).padStart(2, "0")} /{" "}
          {String(totalCount).padStart(2, "0")}
        </span>
        <div
          role="group"
          aria-label={perPageLabel}
          className="inline-flex items-center gap-1"
        >
          {CARD_PAGE_SIZE_OPTIONS.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={pageSize === size}
              onClick={() => onPageSizeChange(size)}
              className={cn(
                JOURNAL_PRESSABLE,
                "rounded px-1.5 py-0.5 text-[11px]",
                pageSize === size
                  ? "bg-muted font-semibold text-foreground"
                  : "hover:text-foreground"
              )}
            >
              {size}/pg
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 font-mono text-xs"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label={prevLabel}
        >
          <ChevronLeft className="size-3.5" aria-hidden />
          Prev
        </Button>
        <span className="tabular-nums text-foreground">
          {currentPage}/{pageCount}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 font-mono text-xs"
          onClick={() => onPageChange(Math.min(pageCount, currentPage + 1))}
          disabled={currentPage >= pageCount}
          aria-label={nextLabel}
        >
          Next
          <ChevronRight className="size-3.5" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
