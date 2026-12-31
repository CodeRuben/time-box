import {
  compareBookStrings,
  compareNullableNumbers,
} from "./book-table-sort";
import type { BookSummaryView } from "./reading-journal-types";

export type ToReadSortKey = "recent" | "title" | "pages";

export function filterAndSortToReadBooks(
  books: BookSummaryView[],
  query: string,
  sortBy: ToReadSortKey
): BookSummaryView[] {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? books.filter(
        (book) =>
          book.title.toLowerCase().includes(normalizedQuery) ||
          book.author.toLowerCase().includes(normalizedQuery)
      )
    : books;

  return [...filtered].sort((a, b) => {
    if (sortBy === "title") {
      return compareBookStrings(a.title, b.title);
    }
    if (sortBy === "pages") {
      return (
        compareNullableNumbers(a.totalPages, b.totalPages, "desc") ||
        compareBookStrings(a.title, b.title)
      );
    }
    return (
      b.createdAt.localeCompare(a.createdAt) ||
      compareBookStrings(a.title, b.title)
    );
  });
}
