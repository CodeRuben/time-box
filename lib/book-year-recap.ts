import type { BookSummaryView } from "./reading-journal-types";

export interface BookYearRecap {
  finishedBooks: number;
  finishedPages: number;
  averageRating: number | null;
  currentlyReading: number;
}

export function getFinishedBooksForYear(
  books: BookSummaryView[],
  year: number
): BookSummaryView[] {
  const yearPrefix = `${year}-`;
  // Books finished without a recorded date can't be placed in any year, so
  // they count toward the recap rather than silently disappearing.
  return books.filter(
    (book) =>
      book.status === "finished" &&
      (book.finishedOn === null || book.finishedOn.startsWith(yearPrefix))
  );
}

/** A length we actually know. Missing totals are not guessed. */
export function knownPageCount(book: BookSummaryView): number | null {
  if (book.totalPages === null || book.totalPages <= 0) return null;
  return book.totalPages;
}

export function averageKnownPageCount(
  books: BookSummaryView[]
): number | null {
  const counts = books.flatMap((book) => {
    const pages = knownPageCount(book);
    return pages === null ? [] : [pages];
  });
  if (counts.length === 0) return null;
  const total = counts.reduce((sum, pages) => sum + pages, 0);
  return Math.round(total / counts.length);
}

export function getBookYearRecap(
  books: BookSummaryView[],
  year: number
): BookYearRecap {
  const finishedThisYear = getFinishedBooksForYear(books, year);
  const ratedBooks = finishedThisYear.filter(
    (book): book is BookSummaryView & { rating: number } => book.rating !== null
  );
  const ratingTotal = ratedBooks.reduce((total, book) => total + book.rating, 0);

  return {
    finishedBooks: finishedThisYear.length,
    finishedPages: finishedThisYear.reduce(
      (total, book) => total + (knownPageCount(book) ?? 0),
      0
    ),
    averageRating:
      ratedBooks.length > 0 ? ratingTotal / ratedBooks.length / 4 : null,
    currentlyReading: books.filter((book) => book.status === "reading").length,
  };
}
