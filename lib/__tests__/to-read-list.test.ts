import { describe, expect, it } from "vitest";
import type { BookSummaryView } from "../reading-journal-types";
import { filterAndSortToReadBooks } from "../to-read-list";

function makeUnreadBook(
  overrides: Partial<BookSummaryView> & Pick<BookSummaryView, "id" | "title">
): BookSummaryView {
  return {
    author: "",
    coverUrl: "",
    totalPages: null,
    status: "to-read",
    rating: null,
    currentPage: null,
    startedOn: null,
    finishedOn: null,
    tags: [],
    readingDaysCount: 0,
    latestThought: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("filterAndSortToReadBooks", () => {
  const books = [
    makeUnreadBook({
      id: "older",
      title: "Dune",
      author: "Frank Herbert",
      totalPages: 412,
      createdAt: "2026-01-01T00:00:00.000Z",
    }),
    makeUnreadBook({
      id: "newer",
      title: "Babel",
      author: "R.F. Kuang",
      totalPages: 560,
      createdAt: "2026-03-01T00:00:00.000Z",
    }),
    makeUnreadBook({
      id: "unknown-pages",
      title: "Piranesi",
      author: "Susanna Clarke",
      totalPages: null,
      createdAt: "2026-02-01T00:00:00.000Z",
    }),
  ];

  it("sorts by recent createdAt descending by default", () => {
    expect(filterAndSortToReadBooks(books, "", "recent").map((b) => b.id)).toEqual([
      "newer",
      "unknown-pages",
      "older",
    ]);
  });

  it("sorts by title ascending case-insensitively", () => {
    const mixedCase = [
      ...books,
      makeUnreadBook({
        id: "lowercase",
        title: "annihilation",
        author: "Jeff VanderMeer",
      }),
    ];
    expect(
      filterAndSortToReadBooks(mixedCase, "", "title").map((b) => b.id)
    ).toEqual(["lowercase", "newer", "older", "unknown-pages"]);
  });

  it("sorts by page count descending and keeps unknown pages last", () => {
    expect(filterAndSortToReadBooks(books, "", "pages").map((b) => b.id)).toEqual([
      "newer",
      "older",
      "unknown-pages",
    ]);
  });

  it("filters by title or author case-insensitively", () => {
    expect(
      filterAndSortToReadBooks(books, "  herbert ", "recent").map((b) => b.id)
    ).toEqual(["older"]);
    expect(
      filterAndSortToReadBooks(books, "pira", "recent").map((b) => b.id)
    ).toEqual(["unknown-pages"]);
  });
});
