import { describe, expect, it } from "vitest";

import { filterBooksByTagsAndAuthors } from "../book-list-filter";
import type { BookSummaryView } from "../reading-journal-types";

function makeBook(
  overrides: Partial<BookSummaryView> = {}
): BookSummaryView {
  return {
    id: "book-id",
    title: "Book",
    author: "Author",
    coverUrl: "",
    totalPages: 200,
    status: "finished",
    rating: null,
    currentPage: 50,
    startedOn: "2026-01-01",
    finishedOn: "2026-02-01",
    tags: [],
    readingDaysCount: 0,
    latestThought: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("filterBooksByTagsAndAuthors", () => {
  const books = [
    makeBook({
      id: "a",
      author: "Ursula K. Le Guin",
      tags: [
        { key: "sci-fi", name: "sci-fi" },
        { key: "classic", name: "classic" },
      ],
    }),
    makeBook({
      id: "b",
      author: "  ursula  k. le guin ",
      status: "abandoned",
      tags: [{ key: "sci-fi", name: "sci-fi" }],
    }),
    makeBook({
      id: "c",
      author: "Kazuo Ishiguro",
      tags: [
        { key: "sci-fi", name: "sci-fi" },
        { key: "classic", name: "classic" },
      ],
    }),
    makeBook({
      id: "d",
      author: "",
      tags: [{ key: "classic", name: "classic" }],
    }),
  ];

  it("requires every selected tag and any selected author", () => {
    expect(
      filterBooksByTagsAndAuthors(books, ["sci-fi", "classic"], [
        "ursula k. le guin",
      ]).map((book) => book.id)
    ).toEqual(["a"]);
  });

  it("matches authors after collapsing whitespace and ignoring blank authors", () => {
    expect(
      filterBooksByTagsAndAuthors(books, [], ["ursula k. le guin"]).map(
        (book) => book.id
      )
    ).toEqual(["a", "b"]);
    expect(
      filterBooksByTagsAndAuthors(books, [], ["ursula k. le guin"]).some(
        (book) => book.id === "d"
      )
    ).toBe(false);
  });

  it("returns the original list when no filters are selected", () => {
    expect(filterBooksByTagsAndAuthors(books, [], [])).toEqual(books);
  });
});
