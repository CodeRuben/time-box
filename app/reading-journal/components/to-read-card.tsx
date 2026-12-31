"use client";

import { useMemo, useRef, useState } from "react";
import { Bookmark, BookOpen, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getPageCount,
  getVisibleBookRange,
  paginateItems,
} from "@/lib/book-table-pagination";
import {
  filterAndSortToReadBooks,
  type ToReadSortKey,
} from "@/lib/to-read-list";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BookListPaginationFooter,
  type CardPageSize,
} from "./book-list-pagination-footer";
import {
  BookCoverThumb,
  BookRowTitleLink,
  TagsButton,
  bookHref,
} from "./book-table-cells";

const SORT_OPTIONS: { value: ToReadSortKey; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "title", label: "Title" },
  { value: "pages", label: "Pages" },
];

interface ToReadCardProps {
  books: BookSummaryView[];
  onOpenTags: (book: BookSummaryView) => void;
  onStartReading: (bookId: string) => Promise<void>;
  onAddToList: () => void;
  hasActiveListFilter: boolean;
  onClearListFilters: () => void;
}

function ToReadBookRow({
  book,
  onOpenTags,
  onStartReading,
}: {
  book: BookSummaryView;
  onOpenTags: (book: BookSummaryView) => void;
  onStartReading: (bookId: string) => Promise<void>;
}) {
  const coverRef = useRef<HTMLSpanElement>(null);
  const href = bookHref(book.id);

  return (
    <div className="group relative flex items-center justify-between gap-3 py-2.5 transition-colors duration-150 ease-out hover:bg-muted/40">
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
            className="block min-w-0 truncate text-[13px] font-medium text-foreground group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4"
          >
            {book.title}
          </BookRowTitleLink>
          <span className="truncate text-xs text-muted-foreground">
            {book.author || "—"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
        <TagsButton book={book} compact onOpenTags={onOpenTags} />

        <span className="hidden w-11 text-right font-mono text-[10px] tabular-nums text-muted-foreground sm:inline">
          {book.totalPages ? `${book.totalPages}p` : "—"}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Start reading ${book.title}`}
          className="relative z-10 h-7 gap-1.5 px-2.5 text-xs transition-transform duration-150 active:scale-[0.97] ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
          onClick={(event) => {
            event.stopPropagation();
            void onStartReading(book.id);
          }}
        >
          <BookOpen className="size-3.5" aria-hidden />
          Start reading
        </Button>
      </div>
    </div>
  );
}

export function ToReadCard({
  books,
  onOpenTags,
  onStartReading,
  onAddToList,
  hasActiveListFilter,
  onClearListFilters,
}: ToReadCardProps) {
  const [sortBy, setSortBy] = useState<ToReadSortKey>("recent");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<CardPageSize>(10);

  const visibleBooks = useMemo(
    () => filterAndSortToReadBooks(books, query, sortBy),
    [books, query, sortBy]
  );

  const pageCount = getPageCount(visibleBooks.length, pageSize);
  const currentPage = Math.min(page, pageCount);
  const pageItems = paginateItems(visibleBooks, currentPage, pageSize);
  const { first: firstVisible, last: lastVisible } = getVisibleBookRange(
    visibleBooks.length,
    currentPage,
    pageSize
  );

  const hasUnreadBooks = books.length > 0;

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Bookmark className="size-4 text-primary" aria-hidden />
            <CardTitle className="text-sm font-semibold">To Read</CardTitle>
            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
              {books.length}
            </span>
          </div>

          <div
            role="group"
            aria-label="To Read sort"
            className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground"
          >
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={sortBy === option.value}
                onClick={() => {
                  setSortBy(option.value);
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer rounded px-2 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sortBy === option.value
                    ? "bg-primary/12 font-semibold text-primary"
                    : "hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Filter reading list..."
              aria-label="Filter reading list"
              className="h-8 pr-3 pl-8 text-xs"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 text-xs"
            onClick={onAddToList}
          >
            <Plus className="size-3.5" aria-hidden />
            Add to list
          </Button>
        </div>
      </CardHeader>

      <CardContent className="px-5 pb-5">
        {!hasUnreadBooks ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/80 py-8 text-center">
            <p className="text-xs text-muted-foreground">
              {hasActiveListFilter
                ? "No unread books match the selected filters."
                : "No books on your reading list yet."}
            </p>
            {hasActiveListFilter ? (
              <Button variant="outline" size="sm" onClick={onClearListFilters}>
                Clear filters
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={onAddToList}>
                <Plus className="size-3.5" aria-hidden />
                Add to reading list
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-border/50">
              {pageItems.map((book) => (
                <ToReadBookRow
                  key={book.id}
                  book={book}
                  onOpenTags={onOpenTags}
                  onStartReading={onStartReading}
                />
              ))}
              {pageItems.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                  <p className="text-xs text-muted-foreground">
                    No books match that search.
                  </p>
                </div>
              )}
            </div>

            <BookListPaginationFooter
              firstVisible={firstVisible}
              lastVisible={lastVisible}
              totalCount={visibleBooks.length}
              currentPage={currentPage}
              pageCount={pageCount}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              perPageLabel="To Read books per page"
              prevLabel="Previous To Read page"
              nextLabel="Next To Read page"
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
