"use client";

import { useRef } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import {
  averageKnownPageCount,
  getBookYearRecap,
  getFinishedBooksForYear,
} from "@/lib/book-year-recap";
import { isPlainLeftClick } from "@/lib/view-transition";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { BookCoverThumb, bookHref } from "./book-table-cells";
import { useBookTransition } from "./book-transition-context";

interface YearRecapProps {
  books: BookSummaryView[];
  year: number;
}

const MAX_FOLIO_COVERS = 8;
const SHELF_COVER_HEIGHT_PX = 44;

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

function ShelfCoverLink({ book }: { book: BookSummaryView }) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const { navigateToBook } = useBookTransition();
  const href = bookHref(book.id);
  const label = book.author ? `${book.title} · ${book.author}` : book.title;

  return (
    <Link
      href={href}
      aria-label={`Open ${book.title}`}
      title={label}
      className="flex w-[1.85rem] shrink-0 cursor-pointer flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={(event) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        navigateToBook(book, coverRef.current);
      }}
    >
      <span
        aria-hidden
        className="mb-0.5 h-[3px] w-full rounded-full opacity-75"
        style={{ backgroundColor: shelfAccent(book.id) }}
      />
      <span
        className="block w-full overflow-hidden rounded-[2px]"
        style={{ height: `${SHELF_COVER_HEIGHT_PX}px` }}
      >
        <BookCoverThumb
          book={book}
          coverRef={coverRef}
          className="block h-full w-full rounded-[2px] shadow-none"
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

  const avgPagesPerBook = averageKnownPageCount(finishedThisYear);

  return (
    <section
      aria-label={`${year} reading recap`}
      className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--journal-recap-border)] bg-[var(--journal-recap-bg)] p-5 lg:col-span-4 sm:p-6"
    >
      <div>
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {year} Annual Folio
        </p>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="text-4xl font-bold tabular-nums tracking-tight text-foreground">
            {recap.finishedBooks.toLocaleString()}
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            {recap.finishedBooks === 1
              ? "book finished this year"
              : "books finished this year"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 font-mono text-xs">
          <p className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" aria-hidden />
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
            <span
              className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400"
              aria-hidden
            />
            <span className="font-semibold tabular-nums text-foreground">
              {recap.currentlyReading.toLocaleString()}
            </span>
            <span className="text-muted-foreground">reading</span>
          </p>
          {avgPagesPerBook !== null && (
            <p className="flex items-center gap-2">
              <span
                className="size-2 rounded-full bg-muted-foreground/75"
                aria-hidden
              />
              <span className="font-semibold tabular-nums text-foreground">
                {avgPagesPerBook.toLocaleString()}p
              </span>
              <span className="text-muted-foreground">avg len</span>
            </p>
          )}
        </div>
      </div>

      {shelfCovers.length > 0 && (
        <div className="border-t border-border/70 pt-4">
          <div className="flex items-end gap-1.5 border-b border-foreground/20 px-0.5 pb-1.5">
            {shelfCovers.map((book) => (
              <ShelfCoverLink key={book.id} book={book} />
            ))}
            {finishedThisYear.length > shelfCovers.length && (
              <span className="flex h-9 items-center pl-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                +{finishedThisYear.length - shelfCovers.length}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
