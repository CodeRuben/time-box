export type BookStatus = "to-read" | "reading" | "finished" | "abandoned";

export interface BookTag {
  key: string;
  name: string;
}

export interface BookEntry {
  id: string;
  date: string; // YYYY-MM-DD
  currentPage: number | null;
  summary: string;
  analysis: string;
  thoughts: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookSummaryView {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  totalPages: number | null;
  status: BookStatus;
  rating: number | null; // 1-20 quarter-star scale, null = unrated
  currentPage: number | null; // derived from latest entry
  startedOn: string | null;
  finishedOn: string | null;
  tags: BookTag[];
  readingDaysCount: number;
  latestThought: string | null;
  createdAt: string;
}

export interface BookDetailView extends BookSummaryView {
  publishedYear: number | null;
  openLibraryKey: string;
  notes: string;
  entries: BookEntry[]; // sorted by date descending
  readingDays: string[]; // YYYY-MM-DD strings, the ticked days
  updatedAt: string;
}

export const BOOK_STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: "to-read", label: "To Read" },
  { value: "reading", label: "Reading" },
  { value: "finished", label: "Finished" },
  { value: "abandoned", label: "Abandoned" },
];

export function isHistoryBook(book: Pick<BookSummaryView, "status">): boolean {
  return book.status === "finished" || book.status === "abandoned";
}

export function hasStartedBook(book: Pick<BookSummaryView, "status">): boolean {
  return (
    book.status === "reading" ||
    book.status === "finished" ||
    book.status === "abandoned"
  );
}

export function buildStatusChangePatch(
  book: Pick<BookSummaryView, "status" | "startedOn" | "finishedOn">,
  nextStatus: BookStatus,
  today: string
): { status: BookStatus; startedOn?: string; finishedOn?: string } {
  const patch: { status: BookStatus; startedOn?: string; finishedOn?: string } = {
    status: nextStatus,
  };
  if (
    book.status === "to-read" &&
    nextStatus === "reading" &&
    book.startedOn === null
  ) {
    patch.startedOn = today;
  }
  if (
    book.status !== "finished" &&
    nextStatus === "finished" &&
    book.finishedOn === null
  ) {
    patch.finishedOn = today;
  }
  return patch;
}
