import { normalizeBookAuthor } from "@/lib/book-authors";
import type { BookSummaryView } from "@/lib/reading-journal-types";

export function filterBooksByTagsAndAuthors(
  books: BookSummaryView[],
  selectedTagKeys: string[],
  selectedAuthorKeys: string[]
): BookSummaryView[] {
  return books.filter((book) => {
    if (
      selectedTagKeys.length > 0 &&
      !selectedTagKeys.every((key) => book.tags.some((tag) => tag.key === key))
    ) {
      return false;
    }

    const authorKey = normalizeBookAuthor(book.author).key;
    if (
      selectedAuthorKeys.length > 0 &&
      (!authorKey || !selectedAuthorKeys.includes(authorKey))
    ) {
      return false;
    }

    return true;
  });
}
