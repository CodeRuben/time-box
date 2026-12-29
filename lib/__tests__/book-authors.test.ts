import { describe, expect, it } from "vitest";

import { normalizeBookAuthor } from "../book-authors";

describe("normalizeBookAuthor", () => {
  it("trims, collapses whitespace, and canonicalizes the key", () => {
    expect(normalizeBookAuthor("  Ursula   K. Le Guin  ")).toEqual({
      key: "ursula k. le guin",
      name: "Ursula K. Le Guin",
    });
  });
});
