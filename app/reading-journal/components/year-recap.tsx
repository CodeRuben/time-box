"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  averageKnownPageCount,
  getBookYearRecap,
  getFinishedBooksForYear,
  knownPageCount,
} from "@/lib/book-year-recap";
import { formatRating } from "@/lib/reading-progress";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { Card, CardContent } from "@/components/ui/card";
import { BookCoverThumb, bookHref } from "./book-table-cells";
import { useBookTransition } from "./book-transition-context";
import { isPlainLeftClick } from "@/lib/view-transition";

interface YearRecapProps {
  books: BookSummaryView[];
  year: number;
}

const MAX_FOLIO_COVERS = 10;
const SHELF_MIN_PX = 38;
const SHELF_RANGE_PX = 22;

// Covers don't store a sampled accent, so the shelf cap uses a stable hue.
const SHELF_ACCENTS = [
  "#0284c7",
  "#0d9488",
  "#16a34a",
  "#ca8a04",
  "#ea580c",
  "#e11d48",
  "#9333ea",
  "#4f46e5",
];

function shelfAccent(bookId: string): string {
  let hash = 0;
  for (let index = 0; index < bookId.length; index++) {
    hash = (hash * 31 + bookId.charCodeAt(index)) >>> 0;
  }
  return SHELF_ACCENTS[hash % SHELF_ACCENTS.length];
}

function formatAverageRating(averageRating: number | null): string {
  if (averageRating === null) return "—";
  return `${averageRating.toFixed(2).replace(/\.?0+$/, "")}/5`;
}

function ShelfCoverLink({
  book,
  heightPx,
  isSelected,
  onHover,
}: {
  book: BookSummaryView;
  heightPx: number;
  isSelected: boolean;
  onHover: (bookId: string) => void;
}) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const { navigateToBook } = useBookTransition();

  return (
    <Link
      href={bookHref(book.id)}
      onClick={(event) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        navigateToBook(book, coverRef.current);
      }}
      onMouseEnter={() => onHover(book.id)}
      onFocus={() => onHover(book.id)}
      aria-label={book.author ? `${book.title} by ${book.author}` : book.title}
      className={cn(
        "flex w-[1.85rem] cursor-pointer flex-col items-center rounded-[2px] outline-none transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-sky-500 motion-reduce:transition-none",
        isSelected ? "-translate-y-1.5" : "hover:-translate-y-0.5"
      )}
    >
      <span
        aria-hidden
        className="mb-0.5 h-[3px] w-full rounded-full transition-opacity duration-150 motion-reduce:transition-none"
        style={{
          backgroundColor: shelfAccent(book.id),
          opacity: isSelected ? 1 : 0.45,
        }}
      />
      <span
        className="block w-full overflow-hidden rounded-[2px]"
        style={{ height: `${heightPx}px` }}
      >
        <BookCoverThumb
          book={book}
          coverRef={coverRef}
          className={cn(
            "block h-full w-full rounded-[2px] shadow-none transition-opacity duration-150 ease-out motion-reduce:transition-none",
            isSelected
              ? "opacity-100 ring-1 ring-foreground/40"
              : "opacity-80 hover:opacity-100"
          )}
        />
      </span>
    </Link>
  );
}

export function YearRecap({ books, year }: YearRecapProps) {
  const recap = getBookYearRecap(books, year);
  const finishedThisYear = [...getFinishedBooksForYear(books, year)].sort(
    (a, b) => (b.finishedOn ?? "").localeCompare(a.finishedOn ?? "")
  );
  const shelfCovers = finishedThisYear.slice(0, MAX_FOLIO_COVERS);
  const [hoveredBookId, setHoveredBookId] = useState<string | null>(null);

  const activeBook =
    shelfCovers.find((book) => book.id === hoveredBookId) ??
    shelfCovers[0] ??
    null;
  const avgPagesPerBook = averageKnownPageCount(finishedThisYear);
  const knownPages = shelfCovers.flatMap((book) => {
    const pages = knownPageCount(book);
    return pages === null ? [] : [pages];
  });
  const maxPages = Math.max(1, ...knownPages);

  return (
    <section aria-label={`${year} reading recap`} className="mb-6">
      <Card className="gap-0 py-0">
        <CardContent className="px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {year} Annual Folio
          </p>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="text-4xl font-bold tabular-nums tracking-tight text-foreground">
              {recap.finishedBooks.toLocaleString()}
            </span>
            <span className="text-lg font-medium tracking-tight text-muted-foreground">
              {recap.finishedBooks === 1
                ? "book finished this year"
                : "books finished this year"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs">
            <p className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-sky-500" aria-hidden />
              <span className="font-semibold tabular-nums text-foreground">
                {recap.finishedPages.toLocaleString()}
              </span>
              <span className="text-muted-foreground">pages</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Star
                className="size-3 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                aria-hidden
              />
              <span className="font-semibold tabular-nums text-foreground">
                {formatAverageRating(recap.averageRating)}
              </span>
              <span className="text-muted-foreground">avg</span>
            </p>
            <p className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              <span className="font-semibold tabular-nums text-foreground">
                {recap.currentlyReading.toLocaleString()}
              </span>
              <span className="text-muted-foreground">reading</span>
            </p>
            {avgPagesPerBook !== null && (
              <p className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-violet-500" aria-hidden />
                <span className="font-semibold tabular-nums text-foreground">
                  {avgPagesPerBook.toLocaleString()}p
                </span>
                <span className="text-muted-foreground">avg length</span>
              </p>
            )}
          </div>
        </div>

        {shelfCovers.length > 0 && (
          <div className="flex flex-col items-start gap-2.5 lg:items-end">
            <div className="flex items-end gap-1.5 border-b border-foreground/20 px-1 pb-1.5">
              {shelfCovers.map((book) => {
                const isSelected = activeBook?.id === book.id;
                const pages = knownPageCount(book);
                // No recorded length has no ratio, so the spine stays at the short end.
                const heightPx =
                  pages === null
                    ? SHELF_MIN_PX
                    : Math.round(SHELF_MIN_PX + (pages / maxPages) * SHELF_RANGE_PX);
                return (
                  <ShelfCoverLink
                    key={book.id}
                    book={book}
                    heightPx={heightPx}
                    isSelected={isSelected}
                    onHover={setHoveredBookId}
                  />
                );
              })}
              {finishedThisYear.length > shelfCovers.length && (
                <span className="flex h-10 items-center pl-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                  +{finishedThisYear.length - shelfCovers.length}
                </span>
              )}
            </div>
            {activeBook && (
              <p className="max-w-md truncate font-mono text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  {activeBook.title}
                </span>
                {activeBook.author ? ` · ${activeBook.author}` : ""}
                {activeBook.totalPages ? ` · ${activeBook.totalPages}p` : ""}
                {activeBook.rating !== null
                  ? ` · ${formatRating(activeBook.rating)}/5`
                  : ""}
              </p>
            )}
          </div>
        )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
