import { normalizeBookAuthor } from "./book-authors";
import {
  hasStartedBook,
  isHistoryBook,
  type BookSummaryView,
} from "./reading-journal-types";

export type RecapPeriod = number | "all";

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
  return books.filter(
    (book) =>
      book.status === "finished" &&
      book.finishedOn !== null &&
      book.finishedOn.startsWith(yearPrefix)
  );
}

export function getFinishedBooksForPeriod(
  books: BookSummaryView[],
  period: RecapPeriod
): BookSummaryView[] {
  if (period === "all") {
    return books.filter((book) => book.status === "finished");
  }
  return getFinishedBooksForYear(books, period);
}

export function getAvailableRecapYears(
  books: BookSummaryView[],
  currentYear: number
): number[] {
  const years = new Set<number>([currentYear]);
  for (const book of books) {
    if (book.status !== "finished" || !book.finishedOn) continue;
    const match = /^(\d{4})-/.exec(book.finishedOn);
    if (!match) continue;
    years.add(Number(match[1]));
  }
  return [...years].sort((a, b) => b - a);
}

export function getUndatedFinishedBooksCount(books: BookSummaryView[]): number {
  return books.filter(
    (book) => book.status === "finished" && book.finishedOn === null
  ).length;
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
  period: RecapPeriod
): BookYearRecap {
  const finishedInPeriod = getFinishedBooksForPeriod(books, period);
  const ratedBooks = finishedInPeriod.filter(
    (book): book is BookSummaryView & { rating: number } => book.rating !== null
  );
  const ratingTotal = ratedBooks.reduce((total, book) => total + book.rating, 0);

  return {
    finishedBooks: finishedInPeriod.length,
    finishedPages: finishedInPeriod.reduce(
      (total, book) => total + (knownPageCount(book) ?? 0),
      0
    ),
    averageRating:
      ratedBooks.length > 0 ? ratingTotal / ratedBooks.length / 4 : null,
    currentlyReading: books.filter((book) => book.status === "reading").length,
  };
}

export interface RatingDistributionBucket {
  label: string;
  minQuarter: number;
  maxQuarter: number;
  count: number;
}

export function getRatingDistribution(
  books: BookSummaryView[]
): RatingDistributionBucket[] {
  const buckets: RatingDistributionBucket[] = [
    { label: "4.5–5★", minQuarter: 18, maxQuarter: 20, count: 0 },
    { label: "4.0–4.25★", minQuarter: 16, maxQuarter: 17, count: 0 },
    { label: "3.5–3.75★", minQuarter: 14, maxQuarter: 15, count: 0 },
    { label: "< 3.5★", minQuarter: 1, maxQuarter: 13, count: 0 },
  ];

  for (const book of books) {
    if (!hasStartedBook(book)) continue;
    const rating = book.rating;
    if (rating === null) continue;
    const match = buckets.find(
      (bucket) => rating >= bucket.minQuarter && rating <= bucket.maxQuarter
    );
    if (match) match.count += 1;
  }

  return buckets;
}

export interface BookTagStat {
  key: string;
  name: string;
  count: number;
  avgRating: number | null;
}

export function getBookTagStats(books: BookSummaryView[]): BookTagStat[] {
  const byKey = new Map<
    string,
    { key: string; name: string; count: number; ratingSum: number; ratedCount: number }
  >();

  for (const book of books) {
    if (!hasStartedBook(book)) continue;
    for (const tag of book.tags) {
      const entry = byKey.get(tag.key) ?? {
        key: tag.key,
        name: tag.name,
        count: 0,
        ratingSum: 0,
        ratedCount: 0,
      };
      entry.count += 1;
      if (book.rating !== null) {
        entry.ratingSum += book.rating;
        entry.ratedCount += 1;
      }
      byKey.set(tag.key, entry);
    }
  }

  return [...byKey.values()]
    .map((entry) => ({
      key: entry.key,
      name: entry.name,
      count: entry.count,
      avgRating:
        entry.ratedCount > 0 ? entry.ratingSum / entry.ratedCount / 4 : null,
    }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export interface BookAuthorStat {
  key: string;
  name: string;
  count: number;
}

export function getBookAuthorStats(books: BookSummaryView[]): BookAuthorStat[] {
  const byKey = new Map<string, BookAuthorStat>();

  for (const book of books) {
    // History lists finished and abandoned books, so author chips count both.
    if (!isHistoryBook(book)) continue;
    const author = normalizeBookAuthor(book.author);
    if (!author.name) continue;
    const entry = byKey.get(author.key) ?? {
      key: author.key,
      name: author.name,
      count: 0,
    };
    entry.count += 1;
    byKey.set(author.key, entry);
  }

  return [...byKey.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
}
