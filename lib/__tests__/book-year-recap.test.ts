import { describe, expect, it } from "vitest";
import type { BookSummaryView } from "../reading-journal-types";
import {
  averageKnownPageCount,
  getAvailableRecapYears,
  getBookAuthorStats,
  getBookTagStats,
  getBookYearRecap,
  getFinishedBooksForPeriod,
  getFinishedBooksForYear,
  getRatingDistribution,
  getUndatedFinishedBooksCount,
} from "../book-year-recap";

function makeBook(
  overrides: Partial<BookSummaryView> = {}
): BookSummaryView {
  return {
    id: "book-id",
    title: "Book",
    author: "Author",
    coverUrl: "",
    totalPages: 200,
    status: "reading",
    rating: null,
    currentPage: 50,
    startedOn: "2026-01-01",
    finishedOn: null,
    tags: [],
    readingDaysCount: 0,
    latestThought: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("getBookYearRecap", () => {
  it("excludes books finished in other years", () => {
    const books = [
      makeBook({
        id: "this-year",
        status: "finished",
        finishedOn: "2026-03-01",
      }),
      makeBook({
        id: "last-year",
        status: "finished",
        finishedOn: "2025-12-31",
      }),
    ];

    expect(getBookYearRecap(books, 2026).finishedBooks).toBe(1);
  });

  it("excludes finished books without a finished date from specific years and includes them in all-time", () => {
    const books = [
      makeBook({ id: "undated", status: "finished", finishedOn: null }),
      makeBook({ id: "dated", status: "finished", finishedOn: "2026-03-01" }),
      makeBook({ id: "prior", status: "finished", finishedOn: "2025-11-15" }),
    ];

    expect(getBookYearRecap(books, 2026).finishedBooks).toBe(1);
    expect(getBookYearRecap(books, "all").finishedBooks).toBe(3);
  });

  it("totals known pages and averages rated finished books", () => {
    const books = [
      makeBook({
        id: "one",
        status: "finished",
        finishedOn: "2026-02-01",
        totalPages: 250,
        rating: 16,
      }),
      makeBook({
        id: "two",
        status: "finished",
        finishedOn: "2026-04-01",
        totalPages: 150,
        rating: 20,
      }),
      makeBook({
        id: "unrated",
        status: "finished",
        finishedOn: "2026-06-01",
        totalPages: null,
      }),
    ];

    const recap = getBookYearRecap(books, 2026);

    expect(recap.finishedPages).toBe(400);
    expect(recap.averageRating).toBe(4.5);
  });

  it("reports active books and handles a year without ratings", () => {
    const books = [
      makeBook({ id: "one" }),
      makeBook({ id: "two" }),
      makeBook({
        id: "finished",
        status: "finished",
        finishedOn: "2026-05-01",
      }),
    ];

    const recap = getBookYearRecap(books, 2026);

    expect(recap.currentlyReading).toBe(2);
    expect(recap.averageRating).toBeNull();
  });

  it("excludes to-read books from recap even when they have pages, ratings, or finish dates", () => {
    const books = [
      makeBook({
        id: "unread",
        status: "to-read",
        totalPages: 500,
        rating: 20,
        finishedOn: "2026-06-01",
      }),
      makeBook({
        id: "finished",
        status: "finished",
        totalPages: 200,
        rating: 16,
        finishedOn: "2026-05-01",
      }),
    ];

    const recap = getBookYearRecap(books, 2026);
    expect(recap).toEqual({
      finishedBooks: 1,
      finishedPages: 200,
      averageRating: 4,
      currentlyReading: 0,
    });
    expect(getFinishedBooksForYear(books, 2026).map((b) => b.id)).toEqual([
      "finished",
    ]);
  });
  it("computes all-time totals across years and undated finished books", () => {
    const books = [
      makeBook({
        id: "y2025",
        status: "finished",
        finishedOn: "2025-10-01",
        totalPages: 300,
        rating: 16,
      }),
      makeBook({
        id: "y2026",
        status: "finished",
        finishedOn: "2026-03-01",
        totalPages: 200,
        rating: 20,
      }),
      makeBook({
        id: "undated",
        status: "finished",
        finishedOn: null,
        totalPages: 100,
        rating: null,
      }),
      makeBook({
        id: "reading",
        status: "reading",
        totalPages: 400,
      }),
    ];

    expect(getBookYearRecap(books, "all")).toEqual({
      finishedBooks: 3,
      finishedPages: 600,
      averageRating: 4.5,
      currentlyReading: 1,
    });
  });
});

describe("getFinishedBooksForYear", () => {
  it("matches only finished books dated in the requested year", () => {
    const books = [
      makeBook({ id: "undated", status: "finished", finishedOn: null }),
      makeBook({ id: "dated", status: "finished", finishedOn: "2026-03-01" }),
      makeBook({
        id: "last-year",
        status: "finished",
        finishedOn: "2025-12-31",
      }),
    ];

    expect(
      getFinishedBooksForYear(books, 2026).map((book) => book.id)
    ).toEqual(["dated"]);
  });
});

describe("getFinishedBooksForPeriod", () => {
  it("filters by year when given a number and returns all finished books for 'all'", () => {
    const books = [
      makeBook({ id: "undated", status: "finished", finishedOn: null }),
      makeBook({ id: "y2026", status: "finished", finishedOn: "2026-03-01" }),
      makeBook({ id: "y2025", status: "finished", finishedOn: "2025-12-31" }),
      makeBook({ id: "reading", status: "reading", finishedOn: "2026-04-01" }),
      makeBook({ id: "abandoned", status: "abandoned", finishedOn: "2026-04-01" }),
      makeBook({ id: "to-read", status: "to-read", finishedOn: "2026-04-01" }),
    ];

    expect(
      getFinishedBooksForPeriod(books, 2026).map((book) => book.id)
    ).toEqual(["y2026"]);
    expect(
      getFinishedBooksForPeriod(books, "all")
        .map((book) => book.id)
        .sort()
    ).toEqual(["undated", "y2025", "y2026"]);
  });
});

describe("getAvailableRecapYears", () => {
  it("extracts unique finished years sorted descending, always includes currentYear, and ignores non-finished books", () => {
    const books = [
      makeBook({ id: "a", status: "finished", finishedOn: "2024-05-10" }),
      makeBook({ id: "b", status: "finished", finishedOn: "2026-01-12" }),
      makeBook({ id: "c", status: "finished", finishedOn: "2026-11-20" }),
      makeBook({ id: "d", status: "finished", finishedOn: null }),
      makeBook({ id: "e", status: "finished", finishedOn: "bad-date" }),
      makeBook({ id: "f", status: "to-read", finishedOn: "2023-02-01" }),
      makeBook({ id: "g", status: "abandoned", finishedOn: "2022-07-04" }),
      makeBook({ id: "h", status: "reading", finishedOn: "2021-03-03" }),
    ];

    expect(getAvailableRecapYears(books, 2027)).toEqual([2027, 2026, 2024]);
    expect(getAvailableRecapYears(books, 2026)).toEqual([2026, 2024]);
  });
});

describe("getUndatedFinishedBooksCount", () => {
  it("counts only finished books with a null finishedOn date", () => {
    const books = [
      makeBook({ id: "a", status: "finished", finishedOn: null }),
      makeBook({ id: "b", status: "finished", finishedOn: null }),
      makeBook({ id: "c", status: "finished", finishedOn: "2026-02-01" }),
      makeBook({ id: "d", status: "reading", finishedOn: null }),
      makeBook({ id: "e", status: "abandoned", finishedOn: null }),
      makeBook({ id: "f", status: "to-read", finishedOn: null }),
    ];

    expect(getUndatedFinishedBooksCount(books)).toBe(2);
  });
});

describe("averageKnownPageCount", () => {
  it("skips books with no page count instead of treating them as zero", () => {
    const books = [
      makeBook({
        id: "one",
        status: "finished",
        finishedOn: "2026-02-01",
        totalPages: 250,
      }),
      makeBook({
        id: "two",
        status: "finished",
        finishedOn: "2026-04-01",
        totalPages: 150,
      }),
      makeBook({
        id: "unknown",
        status: "finished",
        finishedOn: "2026-06-01",
        totalPages: null,
      }),
    ];

    expect(averageKnownPageCount(getFinishedBooksForYear(books, 2026))).toBe(
      200
    );
  });
});

describe("getRatingDistribution", () => {
  it("groups quarter-star ratings into distribution buckets and excludes to-read books", () => {
    const books = [
      makeBook({ id: "a", rating: 20 }),
      makeBook({ id: "b", rating: 18 }),
      makeBook({ id: "c", rating: 16 }),
      makeBook({ id: "d", rating: 10 }),
      makeBook({ id: "e", rating: null }),
      makeBook({ id: "unread", status: "to-read", rating: 20 }),
    ];

    const dist = getRatingDistribution(books);
    expect(dist.map((b) => b.count)).toEqual([2, 1, 0, 1]);
  });
});

describe("getBookTagStats", () => {
  it("aggregates book counts and average star ratings per tag and excludes to-read books", () => {
    const books = [
      makeBook({
        id: "a",
        rating: 20,
        tags: [{ key: "sci-fi", name: "sci-fi" }],
      }),
      makeBook({
        id: "b",
        rating: 16,
        tags: [
          { key: "sci-fi", name: "sci-fi" },
          { key: "fiction", name: "fiction" },
        ],
      }),
      makeBook({
        id: "unread",
        status: "to-read",
        rating: 12,
        tags: [
          { key: "sci-fi", name: "sci-fi" },
          { key: "owned", name: "owned" },
        ],
      }),
    ];

    const stats = getBookTagStats(books);
    expect(stats).toEqual([
      {
        key: "sci-fi",
        name: "sci-fi",
        count: 2,
        avgRating: 4.5,
      },
      {
        key: "fiction",
        name: "fiction",
        count: 1,
        avgRating: 4,
      },
    ]);
  });
});

describe("getBookAuthorStats", () => {
  it("counts finished and abandoned books per author and ignores reading, to-read, or blank authors", () => {
    const books = [
      makeBook({ id: "a", status: "finished", author: "Ursula K. Le Guin" }),
      makeBook({
        id: "b",
        status: "finished",
        author: "  ursula   k. le guin ",
      }),
      makeBook({ id: "c", status: "finished", author: "Kazuo Ishiguro" }),
      makeBook({ id: "d", status: "reading", author: "Kazuo Ishiguro" }),
      makeBook({ id: "e", status: "abandoned", author: "Kazuo Ishiguro" }),
      makeBook({ id: "f", status: "finished", author: "   " }),
      makeBook({ id: "g", status: "abandoned", author: "Octavia Butler" }),
      makeBook({ id: "h", status: "to-read", author: "Octavia Butler" }),
    ];

    expect(getBookAuthorStats(books)).toEqual([
      { key: "kazuo ishiguro", name: "Kazuo Ishiguro", count: 2 },
      { key: "ursula k. le guin", name: "Ursula K. Le Guin", count: 2 },
      { key: "octavia butler", name: "Octavia Butler", count: 1 },
    ]);
  });
});
