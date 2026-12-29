"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getPageCount,
  getVisibleBookRange,
  paginateItems,
} from "@/lib/book-table-pagination";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BookCoverThumb,
  BookRowTitleLink,
  RatingBadge,
  TagsButton,
  bookHref,
  formatCompactMonthYear,
} from "./book-table-cells";

type HistoryFilter = "finished" | "abandoned" | "all";
type SortKey = "recent" | "rating" | "pages";

const PAGE_SIZE_OPTIONS = [5, 10, 15] as const;

interface ReadingHistoryCardProps {
  books: BookSummaryView[];
  onOpenTags: (book: BookSummaryView) => void;
  hasActiveListFilter: boolean;
  onClearListFilters: () => void;
}

function historyEmptyMessage({
  hasHistoryBooks,
  hasActiveListFilter,
  query,
  statusFilter,
}: {
  hasHistoryBooks: boolean;
  hasActiveListFilter: boolean;
  query: string;
  statusFilter: HistoryFilter;
}): string {
  if (!hasHistoryBooks && hasActiveListFilter) {
    return "No books match the selected filters.";
  }
  if (!hasHistoryBooks) {
    return "No finished or abandoned books yet.";
  }
  if (query.trim()) {
    return "No books match that search.";
  }
  if (statusFilter === "finished") return "No finished books.";
  if (statusFilter === "abandoned") return "No abandoned books.";
  return "No books match the current filter.";
}

function HistoryBookRow({
  book,
  maxPages,
  showStatus,
  onOpenTags,
}: {
  book: BookSummaryView;
  maxPages: number;
  showStatus: boolean;
  onOpenTags: (book: BookSummaryView) => void;
}) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const href = bookHref(book.id);
  const isAbandoned = book.status === "abandoned";
  const pageWidth =
    book.totalPages && maxPages > 0
      ? Math.max(12, Math.round((book.totalPages / maxPages) * 100))
      : 0;

  return (
    <div className="group relative flex items-center justify-between gap-3 py-2 transition-colors duration-150 ease-out hover:bg-muted/40">
      <div className="flex min-w-0 items-center gap-2.5">
        <BookCoverThumb
          book={book}
          coverRef={coverRef}
          className="h-8 w-[1.45rem] rounded-[2px] shadow-none"
        />
        <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
          <BookRowTitleLink
            book={book}
            href={href}
            coverRef={coverRef}
            className={cn(
              "block min-w-0 truncate text-[13px] font-medium group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4",
              isAbandoned ? "text-muted-foreground" : "text-foreground"
            )}
          >
            {book.title}
          </BookRowTitleLink>
          <span className="truncate text-xs text-muted-foreground">
            {book.author || "—"}
          </span>
          {showStatus && isAbandoned && (
            <span
              className="shrink-0 rounded bg-muted px-1 py-0.5 font-mono text-[9px] uppercase text-muted-foreground"
              title="Did not finish"
            >
              <span aria-hidden>DNF</span>
              <span className="sr-only">Did not finish</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
        <TagsButton book={book} compact onOpenTags={onOpenTags} />

        <div
          className="flex items-center gap-2"
          title={
            book.totalPages ? `${book.totalPages} pages` : "Page count unknown"
          }
        >
          <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-muted sm:block">
            {pageWidth > 0 && (
              <div
                className={cn(
                  "h-full rounded-full transition-colors duration-150",
                  isAbandoned
                    ? "bg-muted-foreground/45"
                    : "bg-primary/65 group-hover:bg-primary"
                )}
                style={{ width: `${pageWidth}%` }}
              />
            )}
          </div>
          <span className="w-9 text-right font-mono text-[10px] tabular-nums text-muted-foreground">
            {book.totalPages ? `${book.totalPages}p` : "—"}
          </span>
        </div>

        <RatingBadge
          rating={book.rating}
          variant="compact"
          className="w-11 justify-end font-mono"
        />

        <span className="hidden w-13 text-right font-mono text-[10px] tabular-nums text-muted-foreground sm:inline">
          {formatCompactMonthYear(book.finishedOn ?? book.startedOn)}
        </span>
      </div>
    </div>
  );
}

export function ReadingHistoryCard({
  books,
  onOpenTags,
  hasActiveListFilter,
  onClearListFilters,
}: ReadingHistoryCardProps) {
  const [statusFilter, setStatusFilter] = useState<HistoryFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10);
  const [pageBooks, setPageBooks] = useState(books);

  if (books !== pageBooks) {
    setPageBooks(books);
    setPage(1);
  }

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = books.filter((book) => {
      if (statusFilter !== "all" && book.status !== statusFilter) return false;
      if (
        q &&
        !book.title.toLowerCase().includes(q) &&
        !book.author.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === "pages") return (b.totalPages ?? 0) - (a.totalPages ?? 0);
      return (b.finishedOn ?? b.startedOn ?? "").localeCompare(
        a.finishedOn ?? a.startedOn ?? ""
      );
    });
  }, [books, query, sortBy, statusFilter]);

  const pageCount = getPageCount(filteredBooks.length, pageSize);
  const currentPage = Math.min(page, pageCount);
  const pageItems = paginateItems(filteredBooks, currentPage, pageSize);
  const maxPages = useMemo(
    () => Math.max(0, ...filteredBooks.map((book) => book.totalPages ?? 0)),
    [filteredBooks]
  );
  const { first: firstVisible, last: lastVisible } = getVisibleBookRange(
    filteredBooks.length,
    currentPage,
    pageSize
  );
  const emptyMessage = historyEmptyMessage({
    hasHistoryBooks: books.length > 0,
    hasActiveListFilter,
    query,
    statusFilter,
  });

  return (
    <Card className="gap-0 py-0 lg:h-full lg:min-h-0">
      <CardHeader className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="History status"
            className="inline-flex rounded-lg border border-border p-0.5 font-mono text-[11px]"
          >
            {(["finished", "abandoned", "all"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={statusFilter === filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-0.5 capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  statusFilter === filter
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {filter}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="History sort"
            className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground"
          >
            {(["recent", "rating", "pages"] as const).map((sort) => (
              <button
                key={sort}
                type="button"
                aria-pressed={sortBy === sort}
                onClick={() => {
                  setSortBy(sort);
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer rounded px-2 py-0.5 capitalize outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sortBy === sort
                    ? "bg-primary/12 font-semibold text-primary"
                    : "hover:text-foreground"
                )}
              >
                {sort}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-52">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Filter books..."
            aria-label="Filter books"
            className="h-8 pr-3 pl-8 text-xs"
          />
        </div>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col px-5 pb-5">
        <div className="scrollbar-themed min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2">
          <div className="divide-y divide-border/50">
            {pageItems.map((book) => (
              <HistoryBookRow
                key={book.id}
                book={book}
                maxPages={maxPages}
                showStatus={statusFilter === "all"}
                onOpenTags={onOpenTags}
              />
            ))}
            {pageItems.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <p className="text-xs text-muted-foreground">{emptyMessage}</p>
                {hasActiveListFilter && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onClearListFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 font-mono text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              {String(firstVisible).padStart(2, "0")}–
              {String(lastVisible).padStart(2, "0")} /{" "}
              {String(filteredBooks.length).padStart(2, "0")}
            </span>
            <div
              role="group"
              aria-label="Books per page"
              className="inline-flex items-center gap-1"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={pageSize === size}
                  onClick={() => {
                    setPageSize(size);
                    setPage(1);
                  }}
                  className={cn(
                    "cursor-pointer rounded px-1.5 py-0.5 text-[11px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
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
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage <= 1}
              aria-label="Previous page"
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
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
              disabled={currentPage >= pageCount}
              aria-label="Next page"
            >
              Next
              <ChevronRight className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
