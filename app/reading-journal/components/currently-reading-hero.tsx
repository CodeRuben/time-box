"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { getProgressPercent } from "@/lib/reading-progress";
import { isPlainLeftClick } from "@/lib/view-transition";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { Button } from "@/components/ui/button";
import { BookCoverThumb, bookHref, formatShortDate } from "./book-table-cells";
import { useBookTransition } from "./book-transition-context";

interface CurrentlyReadingHeroProps {
  books: BookSummaryView[];
  onAddBook: () => void;
}

function pageProgressLabel(book: BookSummaryView): string {
  if (book.currentPage !== null && book.totalPages) {
    return `p. ${book.currentPage} of ${book.totalPages}`;
  }
  if (book.totalPages) return `${book.totalPages} pages`;
  return "No pages logged yet";
}

function startedLabel(book: BookSummaryView): string {
  return book.startedOn
    ? `Started ${formatShortDate(book.startedOn)}`
    : "Reading";
}

function switcherGridClass(count: number): string {
  if (count === 2) return "grid-cols-1 sm:grid-cols-2";
  return "grid-cols-1 sm:grid-cols-3";
}

function CircularMeter({
  percent,
  size = 88,
}: {
  percent: number | null;
  size?: number;
}) {
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = percent ?? 0;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-foreground/15"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-[var(--journal-hero-accent)]"
        />
      </svg>
      <span className="absolute font-mono text-base font-bold tabular-nums text-foreground">
        {percent === null ? "—" : `${percent}%`}
      </span>
    </div>
  );
}

function ReflectionNote({ thought }: { thought: string | null }) {
  if (thought) {
    return (
      <p className="line-clamp-3 rounded-xl bg-[var(--journal-hero-quote-bg)] px-3 py-2 text-xs leading-relaxed text-muted-foreground italic">
        “{thought}”
      </p>
    );
  }

  return (
    <p className="rounded-xl bg-[var(--journal-hero-quote-bg)] px-3 py-2 text-xs leading-relaxed text-muted-foreground/80">
      No reflection logged yet.
    </p>
  );
}

function ActiveBookSwitcher({
  books,
  featuredId,
  onSelect,
}: {
  books: BookSummaryView[];
  featuredId: string;
  onSelect: (bookId: string) => void;
}) {
  return (
    <div className="border-t border-foreground/10 pt-3.5">
      <div
        role="group"
        aria-label="Currently reading books"
        className={cn("grid gap-2", switcherGridClass(books.length))}
      >
        {books.map((book) => {
          const active = book.id === featuredId;
          const pct = getProgressPercent(book.currentPage, book.totalPages);
          return (
            <button
              key={book.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(book.id)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-[color,background-color,border-color,transform] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                active
                  ? "border-[var(--journal-hero-active-border)] bg-[var(--journal-hero-active-bg)] shadow-xs"
                  : "border-transparent bg-[var(--journal-hero-inset)] hover:bg-[var(--journal-hero-inset-hover)]"
              )}
            >
              <BookCoverThumb
                book={book}
                className="h-10 w-[1.7rem] rounded-[2px] shadow-none"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-foreground">
                  {book.title}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {pct !== null ? `${pct}%` : "No pages yet"}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CurrentlyReadingHero({
  books,
  onAddBook,
}: CurrentlyReadingHeroProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const coverRef = useRef<HTMLSpanElement>(null);
  const { navigateToBook } = useBookTransition();

  const featuredBook =
    books.find((book) => book.id === selectedId) ?? books[0] ?? null;

  if (!featuredBook) {
    return (
      <section
        aria-label="Currently reading"
        className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-[var(--journal-hero-border)] bg-[var(--journal-hero-bg)] p-6 text-center shadow-sm lg:col-span-8"
      >
        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BookOpen className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-foreground">
            Nothing currently open
          </h2>
          <p className="text-sm text-muted-foreground">
            Start a book to track your pages, reflections, and daily reading habit.
          </p>
        </div>
        <Button size="sm" onClick={onAddBook}>
          <Plus className="size-4" />
          Add book
        </Button>
      </section>
    );
  }

  const book = featuredBook;
  const percent = getProgressPercent(book.currentPage, book.totalPages);
  const pagesRemaining =
    book.totalPages !== null && book.currentPage !== null
      ? Math.max(0, book.totalPages - book.currentPage)
      : null;
  const href = bookHref(book.id);

  function handleNavigate(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigateToBook(book, coverRef.current);
  }

  return (
    <section
      aria-label="Currently reading"
      className="relative flex h-full flex-col justify-between gap-5 overflow-hidden rounded-2xl border border-[var(--journal-hero-border)] bg-[var(--journal-hero-bg)] p-5 shadow-md lg:col-span-8 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--journal-hero-badge-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--journal-hero-badge-fg)]">
          <Sparkles className="size-3" aria-hidden />
          Currently Reading
        </span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {pageProgressLabel(book)}
          {(book.readingDaysCount ?? 0) > 0
            ? ` · ${book.readingDaysCount}d logged`
            : ""}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-center">
        <Link
          href={href}
          onClick={handleNavigate}
          aria-label={`Open ${book.title}`}
          className="shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BookCoverThumb
            book={book}
            coverRef={coverRef}
            sizes="96px"
            className="block h-36 w-24 rounded-[4px] shadow-lg"
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <Link
              href={href}
              onClick={handleNavigate}
              className="text-2xl font-bold tracking-tight text-foreground hover:underline hover:decoration-foreground/30 hover:underline-offset-4"
            >
              {book.title}
            </Link>
            {book.author && (
              <p className="text-sm text-muted-foreground">{book.author}</p>
            )}
          </div>

          <p className="font-mono text-xs text-muted-foreground">
            {startedLabel(book)}
            {pagesRemaining !== null
              ? ` · ${pagesRemaining.toLocaleString()} pages remaining`
              : book.currentPage === null
                ? " · No pages logged yet"
                : ""}
          </p>

          <ReflectionNote thought={book.latestThought ?? null} />
        </div>

        <CircularMeter percent={percent} size={88} />
      </div>

      {books.length > 1 && (
        <ActiveBookSwitcher
          books={books}
          featuredId={book.id}
          onSelect={setSelectedId}
        />
      )}
    </section>
  );
}
