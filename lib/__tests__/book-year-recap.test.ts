import { describe, expect, it } from "vitest";
import type { BookSummaryView } from "../reading-journal-types";
import {
  averageKnownPageCount,
  getBookAuthorStats,
  getBookTagStats,
  getBookYearRecap,
  getFinishedBooksForYear,
  getMonthlyFinishedPages,
  getRatingDistribution,
  getUndatedFinishedPages,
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

  it("counts finished books without a finished date", () => {
    const books = [
      makeBook({ id: "undated", status: "finished", finishedOn: null }),
      makeBook({ id: "dated", status: "finished", finishedOn: "2026-03-01" }),
    ];

    expect(getBookYearRecap(books, 2026).finishedBooks).toBe(2);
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
});

describe("getFinishedBooksForYear", () => {
  it("matches the recap membership, including undated finished books", () => {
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
      getFinishedBooksForYear(books, 2026)
        .map((book) => book.id)
        .sort()
    ).toEqual(["dated", "undated"]);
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

describe("getMonthlyFinishedPages", () => {
  it("buckets finished pages by month for the requested year", () => {
    const books = [
      makeBook({
        id: "jan-1",
        status: "finished",
        finishedOn: "2026-01-10",
        totalPages: 300,
      }),
      makeBook({
        id: "jan-2",
        status: "finished",
        finishedOn: "2026-01-22",
        totalPages: 150,
      }),
      makeBook({
        id: "prev-year",
        status: "finished",
        finishedOn: "2025-01-15",
        totalPages: 500,
      }),
    ];

    const months = getMonthlyFinishedPages(books, 2026);
    expect(months).toHaveLength(12);
    expect(months[0]).toMatchObject({ label: "Jan", books: 2, pages: 450 });
    expect(months[1]).toMatchObject({ label: "Feb", books: 0, pages: 0 });
  });

  it("skips finished books that have no finish date", () => {
    const books = [
      makeBook({
        id: "undated",
        status: "finished",
        finishedOn: null,
        totalPages: 220,
      }),
    ];

    const months = getMonthlyFinishedPages(books, 2026);
    expect(months.every((month) => month.books === 0 && month.pages === 0)).toBe(
      true
    );
    expect(getUndatedFinishedPages(books)).toBe(220);
  });
});

describe("getRatingDistribution", () => {
  it("groups quarter-star ratings into distribution buckets", () => {
    const books = [
      makeBook({ id: "a", rating: 20 }),
      makeBook({ id: "b", rating: 18 }),
      makeBook({ id: "c", rating: 16 }),
      makeBook({ id: "d", rating: 10 }),
      makeBook({ id: "e", rating: null }),
    ];

    const dist = getRatingDistribution(books);
    expect(dist.map((b) => b.count)).toEqual([2, 1, 0, 1]);
  });
});

describe("getBookTagStats", () => {
  it("aggregates book counts and average star ratings per tag", () => {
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
    ];

    const stats = getBookTagStats(books);
    expect(stats[0]).toEqual({
      key: "sci-fi",
      name: "sci-fi",
      count: 2,
      avgRating: 4.5,
    });
    expect(stats[1]).toEqual({
      key: "fiction",
      name: "fiction",
      count: 1,
      avgRating: 4,
    });
  });
});

describe("getBookAuthorStats", () => {
  it("counts finished and abandoned books per author and ignores reading or blank authors", () => {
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
    ];

    expect(getBookAuthorStats(books)).toEqual([
      { key: "kazuo ishiguro", name: "Kazuo Ishiguro", count: 2 },
      { key: "ursula k. le guin", name: "Ursula K. Le Guin", count: 2 },
      { key: "octavia butler", name: "Octavia Butler", count: 1 },
    ]);
  });
});
