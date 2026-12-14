"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  sortBooks,
  type BookSortColumn,
  type BookSortDirection,
} from "@/lib/book-table-sort";
import {
  BOOK_TABLE_PAGE_SIZE,
  BOOK_TABLE_PAGE_SIZE_OPTIONS,
  getPageCount,
  getVisibleBookRange,
  paginateItems,
  parseBookTablePageSize,
  type BookTablePageSize,
} from "@/lib/book-table-pagination";
import { getProgressPercent } from "@/lib/reading-progress";
import type { BookStatus, BookSummaryView } from "@/lib/reading-journal-types";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookMobileList } from "./book-mobile-list";
import {
  BookCoverThumb,
  BookRowTitleLink,
  RatingBadge,
  ReadingProgressBar,
  TagsButton,
  bookHref,
  formatShortDate,
  getProgressDetail,
  visibleSortColumns,
} from "./book-table-cells";

interface BookTableProps {
  books: BookSummaryView[];
  status: BookStatus;
  showFinishedOn?: boolean;
  paginated?: boolean;
  onOpenTags: (book: BookSummaryView) => void;
}

function formatLedgerProgress(book: BookSummaryView): string {
  if (book.status === "finished") {
    return book.totalPages ? `${book.totalPages}p` : "done";
  }
  const detail = getProgressDetail(book);
  if (book.status !== "reading") return detail;
  const percent = getProgressPercent(book.currentPage, book.totalPages);
  if (percent === null) return detail;
  return `${percent}% · ${detail}`;
}

function SortableHeader({
  label,
  column,
  activeColumn,
  direction,
  onSort,
  align = "left",
}: {
  label: string;
  column: BookSortColumn;
  activeColumn: BookSortColumn;
  direction: BookSortDirection;
  onSort: (column: BookSortColumn) => void;
  align?: "left" | "right";
}) {
  const active = activeColumn === column;

  return (
    <th
      aria-sort={
        active ? (direction === "asc" ? "ascending" : "descending") : "none"
      }
      className={cn("px-3 py-2", align === "right" && "text-right")}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em]",
          "text-muted-foreground transition-colors duration-150 ease-out",
          "[@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          "focus-visible:text-foreground focus-visible:outline-none",
          active && "text-foreground underline underline-offset-4",
          align === "right" && "w-full justify-end",
          "motion-reduce:transition-none"
        )}
      >
        {label}
        {active &&
          (direction === "asc" ? (
            <ArrowUp className="size-2.5" aria-hidden />
          ) : (
            <ArrowDown className="size-2.5" aria-hidden />
          ))}
      </button>
    </th>
  );
}

function BookTableRow({
  book,
  rowNumber,
  showFinishedOn,
  showProgress,
  onOpenTags,
}: {
  book: BookSummaryView;
  rowNumber: string;
  showFinishedOn: boolean;
  showProgress: boolean;
  onOpenTags: (book: BookSummaryView) => void;
}) {
  const href = bookHref(book.id);
  const percent = getProgressPercent(book.currentPage, book.totalPages);
  const coverRef = useRef<HTMLSpanElement>(null);

  return (
    <tr className="group relative cursor-pointer transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/35 focus-within:bg-muted/35 motion-reduce:transition-none">
      <td className="relative py-2.5 pl-2 pr-2 font-mono text-[11px] tabular-nums text-muted-foreground/55">
        <span
          aria-hidden
          className="absolute inset-y-1.5 left-0 w-[2px] origin-center scale-y-0 rounded-full bg-sky-500 transition-transform duration-150 ease-out group-hover:scale-y-100 group-focus-within:scale-y-100 motion-reduce:transition-none"
        />
        {rowNumber}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <BookCoverThumb
            book={book}
            coverRef={coverRef}
            className="h-10 w-[1.7rem] rounded-[2px] shadow-none"
          />
          <BookRowTitleLink
            book={book}
            href={href}
            coverRef={coverRef}
            className="block truncate text-[15px] font-medium tracking-[-0.015em] group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4"
          >
            {book.title}
          </BookRowTitleLink>
        </div>
      </td>
      <td className="max-w-[12rem] truncate px-3 py-2.5 text-sm text-muted-foreground">
        {book.author || "—"}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-foreground/80">
        {showProgress && percent !== null ? (
          <div className="flex flex-col gap-1">
            <span>{formatLedgerProgress(book)}</span>
            <ReadingProgressBar percent={percent} className="w-24" />
          </div>
        ) : (
          formatLedgerProgress(book)
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-foreground">
        <RatingBadge
          rating={book.rating}
          variant="compact"
          showScale
          className="font-mono"
        />
      </td>
      <td className="px-3 py-2.5">
        <TagsButton book={book} labeled onOpenTags={onOpenTags} />
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
        {formatShortDate(book.startedOn)}
      </td>
      {showFinishedOn && (
        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-foreground/80">
          {formatShortDate(book.finishedOn)}
        </td>
      )}
    </tr>
  );
}

export function BookTable({
  books,
  status,
  showFinishedOn = false,
  paginated = true,
  onOpenTags,
}: BookTableProps) {
  const [column, setColumn] = useState<BookSortColumn>(
    showFinishedOn ? "finishedOn" : "title"
  );
  const [direction, setDirection] = useState<BookSortDirection>(
    showFinishedOn ? "desc" : "asc"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] =
    useState<BookTablePageSize>(BOOK_TABLE_PAGE_SIZE);

  function handleSort(nextColumn: BookSortColumn) {
    if (nextColumn === column) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setColumn(nextColumn);
      setDirection(
        nextColumn === "rating" ||
          nextColumn === "tags" ||
          nextColumn === "startedOn" ||
          nextColumn === "finishedOn"
          ? "desc"
          : "asc"
      );
    }
    if (paginated) setPage(1);
  }

  function handlePageSizeChange(value: string) {
    const nextSize = parseBookTablePageSize(value);
    if (nextSize === null) return;
    setPageSize(nextSize);
    setPage(1);
  }

  const sortedBooks = sortBooks(books, column, direction);
  const pageCount = getPageCount(sortedBooks.length, pageSize);
  const currentPage = Math.min(page, pageCount);
  const pageItems = paginated
    ? paginateItems(sortedBooks, currentPage, pageSize)
    : sortedBooks;
  const { first: firstVisibleBook, last: lastVisibleBook } =
    getVisibleBookRange(sortedBooks.length, currentPage, pageSize);
  const headers = visibleSortColumns(showFinishedOn);
  const startIndex = (currentPage - 1) * pageSize;
  const showProgress = status === "reading";

  return (
    <div className="space-y-4">
      <BookMobileList
        books={pageItems}
        showProgress={showProgress}
        showFinishedOn={showFinishedOn}
        onOpenTags={onOpenTags}
        column={column}
        direction={direction}
        onSort={handleSort}
      />

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-foreground/20">
              <th className="w-10 py-2 pl-2 pr-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                No.
              </th>
              {headers.map((header) => (
                <SortableHeader
                  key={header.value}
                  label={header.label}
                  column={header.value}
                  activeColumn={column}
                  direction={direction}
                  onSort={handleSort}
                  align={header.align}
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {pageItems.map((book, index) => (
              <BookTableRow
                key={book.id}
                book={book}
                rowNumber={String(startIndex + index + 1).padStart(2, "0")}
                showFinishedOn={showFinishedOn}
                showProgress={showProgress}
                onOpenTags={onOpenTags}
              />
            ))}
          </tbody>
        </table>
      </div>

      {paginated && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-mono text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              {String(firstVisibleBook).padStart(2, "0")}–
              {String(lastVisibleBook).padStart(2, "0")} /{" "}
              {String(sortedBooks.length).padStart(2, "0")}
            </span>
            <Select
              value={String(pageSize)}
              onValueChange={handlePageSizeChange}
            >
              <SelectTrigger
                size="sm"
                aria-label="Books per page"
                className="h-7 w-[6.25rem] rounded-none border-0 border-b border-border bg-transparent px-1 font-mono text-xs shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BOOK_TABLE_PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} / pg
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 font-mono text-xs"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
              aria-label="Prev page"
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
              onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
              disabled={currentPage >= pageCount}
              aria-label="Next page"
            >
              Next
              <ChevronRight className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
