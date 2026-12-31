import { describe, expect, it } from "vitest";
import type { BookSummaryView } from "../reading-journal-types";
import {
  averageKnownPageCount,
  getBookAuthorStats,
  getBookTagStats,
  getBookYearRecap,
  getFinishedBooksForYear,
  getRatingDistribution,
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
