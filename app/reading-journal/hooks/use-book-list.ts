"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { filterBooksByTagsAndAuthors } from "@/lib/book-list-filter";
import { normalizeBookTag } from "@/lib/book-tags";
import {
  buildStatusChangePatch,
  type BookDetailView,
  type BookStatus,
  type BookSummaryView,
  type BookTag,
} from "@/lib/reading-journal-types";

const BOOKS_API = "/api/books";

export interface CreateBookInput {
  title: string;
  author?: string;
  coverUrl?: string;
  totalPages?: number | null;
  publishedYear?: number | null;
  openLibraryKey?: string;
  status?: BookStatus;
}

async function fetchBooks(): Promise<BookSummaryView[]> {
  const response = await fetch(BOOKS_API, {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("Failed to fetch books");
  const payload = (await response.json()) as { data: BookSummaryView[] };
  return payload.data;
}

async function createBookRequest(input: CreateBookInput): Promise<BookSummaryView> {
  const response = await fetch(BOOKS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Failed to create book");
  const payload = (await response.json()) as { data: BookSummaryView };
  return payload.data;
}

async function addBookTagRequest(bookId: string, name: string): Promise<BookTag> {
  const response = await fetch(`${BOOKS_API}/${bookId}/tags`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error("Failed to add tag");
  const payload = (await response.json()) as { data: BookTag };
  return payload.data;
}

async function removeBookTagRequest(bookId: string, name: string): Promise<void> {
  const response = await fetch(`${BOOKS_API}/${bookId}/tags`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error("Failed to remove tag");
}

async function startReadingRequest(
  bookId: string,
  patch: { status: BookStatus; startedOn?: string }
): Promise<BookDetailView> {
  const response = await fetch(`${BOOKS_API}/${bookId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error("Failed to start reading book");
  const payload = (await response.json()) as { data: BookDetailView };
  return payload.data;
}

function sortBookTags(tags: BookTag[]): BookTag[] {
  return [...tags].sort((a, b) => a.key.localeCompare(b.key));
}

function replaceBookTags(
  books: BookSummaryView[],
  bookId: string,
  tags: BookTag[]
): BookSummaryView[] {
  return books.map((book) =>
    book.id === bookId ? { ...book, tags } : book
  );
}

export function useBookList(initialBooks?: BookSummaryView[] | null) {
  const seededOnMountRef = useRef(initialBooks != null);
  const [books, setBooks] = useState<BookSummaryView[]>(
    () => initialBooks ?? []
  );
  const [isLoading, setIsLoading] = useState(() => !seededOnMountRef.current);
  const [isCreating, setIsCreating] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedTagKeys, setSelectedTagKeys] = useState<string[]>([]);
  const [selectedAuthorKeys, setSelectedAuthorKeys] = useState<string[]>([]);
  const [updatingTagBookId, setUpdatingTagBookId] = useState<string | null>(null);
  const booksRef = useRef(books);
  const listRevisionRef = useRef(0);
  booksRef.current = books;

  useEffect(() => {
    let cancelled = false;
    const seededOnMount = seededOnMountRef.current;
    const revisionAtStart = listRevisionRef.current;

    async function load() {
      if (!seededOnMount) {
        setIsLoading(true);
      }
      try {
        const loaded = await fetchBooks();
        if (!cancelled && listRevisionRef.current === revisionAtStart) {
          setBooks(loaded);
        }
      } catch (error) {
        console.error("Failed to load books:", error);
        if (!cancelled && !seededOnMount) setBooks([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const availableTags = useMemo(() => {
    const tagsByKey = new Map<string, BookTag>();

    for (const book of books) {
      for (const tag of book.tags) {
        tagsByKey.set(tag.key, tag);
      }
    }

    return [...tagsByKey.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [books]);

  const filteredBooks = useMemo(
    () =>
      filterBooksByTagsAndAuthors(books, selectedTagKeys, selectedAuthorKeys),
    [books, selectedTagKeys, selectedAuthorKeys]
  );
  const hasActiveListFilter =
    selectedTagKeys.length > 0 || selectedAuthorKeys.length > 0;

  const toggleTagFilter = useCallback((key: string) => {
    setSelectedTagKeys((current) =>
      current.includes(key)
        ? current.filter((selectedKey) => selectedKey !== key)
        : [...current, key]
    );
  }, []);

  const clearTagFilters = useCallback(() => {
    setSelectedTagKeys([]);
  }, []);

  const toggleAuthorFilter = useCallback((key: string) => {
    setSelectedAuthorKeys((current) =>
      current.includes(key)
        ? current.filter((selectedKey) => selectedKey !== key)
        : [...current, key]
    );
  }, []);

  const clearAuthorFilters = useCallback(() => {
    setSelectedAuthorKeys([]);
  }, []);

  const clearListFilters = useCallback(() => {
    setSelectedTagKeys([]);
    setSelectedAuthorKeys([]);
  }, []);

  const addTag = useCallback(async (bookId: string, name: string) => {
    listRevisionRef.current += 1;
    const optimisticTag = normalizeBookTag(name);
    const previous = booksRef.current;
    const book = previous.find((item) => item.id === bookId);
    if (!book) return;

    const tags = book.tags.some((tag) => tag.key === optimisticTag.key)
      ? book.tags
      : sortBookTags([...book.tags, optimisticTag]);
    const optimistic = replaceBookTags(previous, bookId, tags);
    booksRef.current = optimistic;
    setBooks(optimistic);
    setUpdatingTagBookId(bookId);

    try {
      const saved = await addBookTagRequest(bookId, name);
      const current = booksRef.current;
      const currentBook = current.find((item) => item.id === bookId);
      if (!currentBook) return;
      const next = replaceBookTags(
        current,
        bookId,
        sortBookTags([
          ...currentBook.tags.filter((tag) => tag.key !== saved.key),
          saved,
        ])
      );
      booksRef.current = next;
      setBooks(next);
    } catch (error) {
      console.error("Failed to add tag:", error);
      booksRef.current = previous;
      setBooks(previous);
      throw error;
    } finally {
      setUpdatingTagBookId(null);
    }
  }, []);

  const removeTag = useCallback(async (bookId: string, tag: BookTag) => {
    listRevisionRef.current += 1;
    const previous = booksRef.current;
    const book = previous.find((item) => item.id === bookId);
    if (!book) return;

    const optimistic = replaceBookTags(
      previous,
      bookId,
      book.tags.filter((existing) => existing.key !== tag.key)
    );
    booksRef.current = optimistic;
    setBooks(optimistic);
    setUpdatingTagBookId(bookId);

    try {
      await removeBookTagRequest(bookId, tag.name);
    } catch (error) {
      console.error("Failed to remove tag:", error);
      booksRef.current = previous;
      setBooks(previous);
      throw error;
    } finally {
      setUpdatingTagBookId(null);
    }
  }, []);

  const startReading = useCallback(async (bookId: string) => {
    listRevisionRef.current += 1;
    const book = booksRef.current.find((item) => item.id === bookId);
    if (!book) return;

    const patch = buildStatusChangePatch(
      book,
      "reading",
      format(new Date(), "yyyy-MM-dd")
    );
    const optimistic = booksRef.current.map((item) =>
      item.id === bookId
        ? {
            ...item,
            status: patch.status,
            ...(patch.startedOn !== undefined && { startedOn: patch.startedOn }),
          }
        : item
    );
    booksRef.current = optimistic;
    setBooks(optimistic);

    try {
      const updated = await startReadingRequest(bookId, patch);
      const next = booksRef.current.map((item) =>
        item.id === bookId
          ? {
              ...item,
              status: updated.status,
              startedOn: updated.startedOn,
            }
          : item
      );
      booksRef.current = next;
      setBooks(next);
    } catch (error) {
      console.error("Failed to start reading book:", error);
      // Roll back only this book so concurrent mutations to other books stay intact.
      const rolledBack = booksRef.current.map((item) =>
        item.id === bookId
          ? { ...item, status: book.status, startedOn: book.startedOn }
          : item
      );
      booksRef.current = rolledBack;
      setBooks(rolledBack);
    }
  }, []);

  const createBook = useCallback(
    async (input: CreateBookInput) => {
      setIsCreating(true);
      listRevisionRef.current += 1;
      try {
        const created = await createBookRequest(input);
        const refreshed = await fetchBooks();
        setBooks(refreshed);
        return created;
      } finally {
        setIsCreating(false);
      }
    },
    []
  );

  return {
    isLoading,
    books,
    filteredBooks,
    availableTags,
    selectedTagKeys,
    toggleTagFilter,
    clearTagFilters,
    selectedAuthorKeys,
    toggleAuthorFilter,
    clearAuthorFilters,
    hasActiveListFilter,
    clearListFilters,
    addTag,
    removeTag,
    updatingTagBookId,
    startReading,
    isCreating,
    addDialogOpen,
    setAddDialogOpen,
    createBook,
  };
}
