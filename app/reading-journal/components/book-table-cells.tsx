"use client";

import type { ReactNode, Ref, RefObject } from "react";
import Link from "next/link";
import { BookOpen, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRating } from "@/lib/reading-progress";
import {
  BOOK_STATUS_OPTIONS,
  type BookSummaryView,
} from "@/lib/reading-journal-types";
import type { BookSortColumn } from "@/lib/book-table-sort";
import { BookCoverImage } from "./book-cover-image";
import { isPlainLeftClick } from "@/lib/view-transition";
import { useBookTransition } from "./book-transition-context";

export const SORT_COLUMNS: {
  value: BookSortColumn;
  label: string;
  align?: "left" | "right";
}[] = [
  { value: "title", label: "Book" },
  { value: "author", label: "Author" },
  { value: "progress", label: "Progress" },
  { value: "rating", label: "Rating" },
  { value: "tags", label: "Tags" },
  { value: "startedOn", label: "Started", align: "right" },
  { value: "finishedOn", label: "Finished", align: "right" },
];

export const BOOK_ROW_INTERACTION_CLASS =
  "cursor-pointer transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/50 focus-within:bg-muted/50 motion-reduce:transition-none";

export function visibleSortColumns(showFinishedOn: boolean) {
  return SORT_COLUMNS.filter(
    (column) => column.value !== "finishedOn" || showFinishedOn
  );
}

export function isBookSortColumn(value: string): value is BookSortColumn {
  return SORT_COLUMNS.some((column) => column.value === value);
}

export function getStatusLabel(status: BookSummaryView["status"]): string {
  return (
    BOOK_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    status
  );
}

function formatPagePosition(book: BookSummaryView): string | null {
  if (book.currentPage !== null && book.totalPages) {
    return `${book.currentPage} / ${book.totalPages}`;
  }
  if (book.currentPage !== null) {
    return `p. ${book.currentPage}`;
  }
  return null;
}

export function getProgressDetail(book: BookSummaryView): string {
  return formatPagePosition(book) ?? getStatusLabel(book.status);
}

export function getPageCountLabel(book: BookSummaryView): string | null {
  return (
    formatPagePosition(book) ??
    (book.totalPages ? `${book.totalPages} p.` : null)
  );
}

export function formatShortDate(value: string | null): string {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return "—";
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function bookHref(bookId: string): string {
  return `/reading-journal/${bookId}`;
}

export function BookCoverThumb({
  book,
  className,
  coverRef,
}: {
  book: BookSummaryView;
  className?: string;
  coverRef?: Ref<HTMLSpanElement>;
}) {
  return (
    <span
      ref={coverRef}
      data-book-cover-id={book.id}
      className={cn(
        "relative h-11 w-[1.85rem] shrink-0 overflow-hidden rounded-sm border border-border/70 bg-muted shadow-sm",
        "dark:border-border dark:bg-background/40 dark:shadow-none",
        "ring-1 ring-black/[0.03] dark:ring-white/[0.06]",
        className
      )}
    >
      {book.coverUrl ? (
        <BookCoverImage src={book.coverUrl} alt="" sizes="40px" />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          <BookOpen className="size-3 text-muted-foreground/70" />
        </span>
      )}
    </span>
  );
}

export function RatingBadge({
  rating,
  variant = "badge",
  showScale = false,
  className,
}: {
  rating: number | null;
  variant?: "badge" | "compact";
  showScale?: boolean;
  className?: string;
}) {
  if (rating === null) {
    if (variant === "compact" && !showScale) return null;
    return (
      <span
        className={cn(
          "text-xs text-muted-foreground/50",
          showScale && "text-muted-foreground/40",
          className
        )}
      >
        —
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center tabular-nums text-foreground",
        variant === "badge"
          ? "gap-1 rounded-full bg-muted/80 px-2 py-0.5 text-xs font-medium"
          : showScale
            ? "gap-1 text-xs"
            : "gap-0.5 text-xs",
        className
      )}
    >
      <Star
        className={cn(
          "size-3 shrink-0",
          variant === "compact" &&
            "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
        )}
        aria-hidden
      />
      {formatRating(rating)}
      {showScale ? <span className="text-muted-foreground">/5</span> : null}
    </span>
  );
}

export function ReadingProgressBar({
  percent,
  className,
}: {
  percent: number;
  className?: string;
}) {
  return (
    <div
      className={cn("h-1 overflow-hidden rounded-full bg-muted", className)}
      aria-hidden
    >
      <div
        className="h-full rounded-full bg-sky-500 dark:bg-sky-400"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function TagsButton({
  book,
  onOpenTags,
  labeled = false,
}: {
  book: BookSummaryView;
  onOpenTags: (book: BookSummaryView) => void;
  labeled?: boolean;
}) {
  const count = book.tags.length;
  const countLabel = count === 1 ? "1 tag" : `${count} tags`;

  return (
    <button
      type="button"
      className={cn(
        "relative z-10 cursor-pointer items-center outline-none focus-visible:ring-2 focus-visible:ring-ring",
        labeled
          ? "flex w-full min-w-0 max-w-48 flex-wrap gap-1.5 text-left font-mono text-[11px] text-muted-foreground hover:text-foreground"
          : "inline-flex rounded-full bg-muted/80 px-2 py-0.5 text-xs font-medium tabular-nums text-foreground hover:bg-muted"
      )}
      aria-label={labeled ? undefined : countLabel}
      onClick={(event) => {
        event.stopPropagation();
        onOpenTags(book);
      }}
    >
      {labeled ? (
        count > 0 ? (
          book.tags.map((tag) => (
            <span key={tag.key} className="min-w-0 break-words font-medium text-primary">
              #{tag.name}
            </span>
          ))
        ) : (
          "+ tag"
        )
      ) : (
        count
      )}
    </button>
  );
}

export function BookRowTitleLink({
  book,
  href,
  coverRef,
  children,
  className,
}: {
  book: BookSummaryView;
  href: string;
  coverRef: RefObject<HTMLSpanElement | null>;
  children: ReactNode;
  className?: string;
}) {
  const { navigateToBook } = useBookTransition();

  return (
    <Link
      href={href}
      onClick={(event) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        navigateToBook(book, coverRef.current);
      }}
      className={cn(
        "min-w-0 text-sm font-semibold tracking-tight text-foreground",
        "after:absolute after:inset-0 focus-visible:relative focus-visible:z-10",
        className
      )}
    >
      {children}
    </Link>
  );
}
