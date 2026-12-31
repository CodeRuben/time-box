import { describe, expect, it } from "vitest";

import {
  isValidDateParam,
  isValidationError,
  resolveInitialStartedOn,
  resolvePatchedStartedOn,
  validateBookBody,
  validateEntryBody,
} from "../book-api-helpers";
import { buildStatusChangePatch } from "../reading-journal-types";

describe("isValidDateParam", () => {
  it("accepts a well-formed date", () => {
    expect(isValidDateParam("2026-07-04")).toBe(true);
  });

  it("rejects a malformed date", () => {
    expect(isValidDateParam("2026-7-4")).toBe(false);
  });
});

describe("validateBookBody", () => {
  it("requires a title when requireTitle is true", () => {
    const result = validateBookBody({}, { requireTitle: true });
    expect(isValidationError(result)).toBe(true);
  });

  it("allows a missing title when requireTitle is false", () => {
    const result = validateBookBody({ rating: 8 }, { requireTitle: false });
    expect(isValidationError(result)).toBe(false);
  });

  it("rejects an invalid status", () => {
    const result = validateBookBody(
      { title: "Dune", status: "wishlist" },
      { requireTitle: true }
    );
    expect(isValidationError(result)).toBe(true);
  });

  it("accepts to-read status", () => {
    const result = validateBookBody(
      { title: "Dune", status: "to-read", startedOn: null },
      { requireTitle: true }
    );
    expect(isValidationError(result)).toBe(false);
    if (!isValidationError(result)) {
      expect(result.status).toBe("to-read");
      expect(result.startedOn).toBeNull();
    }
  });

  it("rejects a rating of 0", () => {
    const result = validateBookBody({ rating: 0 }, { requireTitle: false });
    expect(isValidationError(result)).toBe(true);
  });

  it("rejects a rating above 5 stars", () => {
    const result = validateBookBody({ rating: 21 }, { requireTitle: false });
    expect(isValidationError(result)).toBe(true);
  });

  it("accepts a quarter-star rating", () => {
    const result = validateBookBody({ rating: 15 }, { requireTitle: false });
    expect(isValidationError(result)).toBe(false);
  });

  it("accepts a null rating", () => {
    const result = validateBookBody({ rating: null }, { requireTitle: false });
    expect(isValidationError(result)).toBe(false);
  });

  it("rejects a badly formatted date", () => {
    const result = validateBookBody(
      { startedOn: "07/04/2026" },
      { requireTitle: false }
    );
    expect(isValidationError(result)).toBe(true);
  });

  it("accepts a fully populated valid body", () => {
    const result = validateBookBody(
      {
        title: "Dune",
        author: "Frank Herbert",
        coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
        totalPages: 412,
        publishedYear: 1965,
        openLibraryKey: "/works/OL893415W",
        status: "reading",
        rating: 18,
        notes: "Great so far.",
        startedOn: "2026-07-01",
        finishedOn: null,
      },
      { requireTitle: true }
    );
    expect(isValidationError(result)).toBe(false);
  });
});

describe("validateEntryBody", () => {
  it("rejects a negative current page", () => {
    const result = validateEntryBody({ currentPage: -5 });
    expect(isValidationError(result)).toBe(true);
  });

  it("accepts an all-empty body", () => {
    const result = validateEntryBody({});
    expect(isValidationError(result)).toBe(false);
  });

  it("rejects a non-string summary", () => {
    const result = validateEntryBody({ summary: 123 });
    expect(isValidationError(result)).toBe(true);
  });
});

describe("resolveInitialStartedOn", () => {
  it("defaults to null for to-read books and today for reading books", () => {
    expect(resolveInitialStartedOn("to-read", undefined, "2026-07-04")).toBeNull();
    expect(resolveInitialStartedOn("reading", undefined, "2026-07-04")).toBe(
      "2026-07-04"
    );
  });

  it("preserves an explicit startedOn value", () => {
    expect(resolveInitialStartedOn("to-read", "2026-01-01", "2026-07-04")).toBe(
      "2026-01-01"
    );
    expect(resolveInitialStartedOn("reading", null, "2026-07-04")).toBeNull();
  });
});

describe("resolvePatchedStartedOn", () => {
  it("populates today when transitioning a to-read book with null startedOn to reading", () => {
    expect(
      resolvePatchedStartedOn(
        { status: "to-read", startedOn: null },
        "reading",
        undefined,
        "2026-07-04"
      )
    ).toBe("2026-07-04");
  });

  it("does not overwrite an existing startedOn or explicit request value", () => {
    expect(
      resolvePatchedStartedOn(
        { status: "to-read", startedOn: "2026-02-01" },
        "reading",
        undefined,
        "2026-07-04"
      )
    ).toBeUndefined();
    expect(
      resolvePatchedStartedOn(
        { status: "to-read", startedOn: null },
        "reading",
        "2026-07-03",
        "2026-07-04"
      )
    ).toBe("2026-07-03");
    expect(
      resolvePatchedStartedOn(
        { status: "finished", startedOn: null },
        "reading",
        undefined,
        "2026-07-04"
      )
    ).toBeUndefined();
  });
});

describe("buildStatusChangePatch", () => {
  it("includes today as startedOn when moving an unstarted to-read book to reading", () => {
    expect(
      buildStatusChangePatch(
        { status: "to-read", startedOn: null },
        "reading",
        "2026-07-04"
      )
    ).toEqual({ status: "reading", startedOn: "2026-07-04" });
  });

  it("omits startedOn when already started or moving to another status", () => {
    expect(
      buildStatusChangePatch(
        { status: "to-read", startedOn: "2026-02-01" },
        "reading",
        "2026-07-04"
      )
    ).toEqual({ status: "reading" });
    expect(
      buildStatusChangePatch(
        { status: "to-read", startedOn: null },
        "abandoned",
        "2026-07-04"
      )
    ).toEqual({ status: "abandoned" });
  });
});
