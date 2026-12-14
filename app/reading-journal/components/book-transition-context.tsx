"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import {
  finishHeldRouteTransition,
  hasHeldRouteTransition,
  navigateWithViewTransition,
} from "@/lib/view-transition";

export const BOOK_COVER_VIEW_TRANSITION_NAME = "book-cover-hero";

interface BookTransitionContextValue {
  cacheBookList: (books: BookSummaryView[]) => void;
  getCachedBookList: () => BookSummaryView[] | null;
  getCachedBook: (bookId: string) => BookSummaryView | null;
  navigateToBook: (
    book: BookSummaryView,
    sourceCoverEl: HTMLElement | null
  ) => void;
  navigateToList: () => void;
  completeTransitionForRoute: (
    routePath: string,
    targetCoverEl: HTMLElement | null
  ) => void;
}

const BookTransitionContext = createContext<BookTransitionContextValue | null>(
  null
);

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function findVisibleBookCover(bookId: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-book-cover-id="${CSS.escape(bookId)}"]`
  );
  for (const el of candidates) {
    if (el.getClientRects().length > 0) {
      return el;
    }
  }
  return null;
}

export function ReadingJournalTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const cachedBooksRef = useRef<Map<string, BookSummaryView>>(new Map());
  const cachedListRef = useRef<BookSummaryView[] | null>(null);
  const stampedElementsRef = useRef<Set<HTMLElement>>(new Set());

  const clearStampedElements = useCallback(() => {
    for (const el of stampedElementsRef.current) {
      el.style.viewTransitionName = "";
    }
    stampedElementsRef.current.clear();
  }, []);

  const stampCoverElement = useCallback((element: HTMLElement | null) => {
    if (!element || prefersReducedMotion()) return;
    element.style.viewTransitionName = BOOK_COVER_VIEW_TRANSITION_NAME;
    stampedElementsRef.current.add(element);
  }, []);

  const completeTransitionForRoute = useCallback(
    (routePath: string, targetCoverEl: HTMLElement | null) => {
      if (!hasHeldRouteTransition(routePath)) return;
      clearStampedElements();
      stampCoverElement(targetCoverEl);
      finishHeldRouteTransition(routePath);
    },
    [clearStampedElements, stampCoverElement]
  );

  const cacheBookList = useCallback((books: BookSummaryView[]) => {
    cachedListRef.current = books;
    cachedBooksRef.current = new Map(books.map((book) => [book.id, book]));
  }, []);

  const getCachedBookList = useCallback(() => cachedListRef.current, []);

  const getCachedBook = useCallback(
    (bookId: string) => cachedBooksRef.current.get(bookId) ?? null,
    []
  );

  const navigateToBook = useCallback(
    (book: BookSummaryView, sourceCoverEl: HTMLElement | null) => {
      cachedBooksRef.current.set(book.id, book);
      navigateWithViewTransition(router, `/reading-journal/${book.id}`, {
        holdForDestination: true,
        prepareOutgoing: () => {
          clearStampedElements();
          stampCoverElement(sourceCoverEl);
        },
        onFinished: clearStampedElements,
      });
    },
    [clearStampedElements, router, stampCoverElement]
  );

  const navigateToList = useCallback(() => {
    navigateWithViewTransition(router, "/reading-journal", {
      holdForDestination: true,
      onFinished: clearStampedElements,
    });
  }, [clearStampedElements, router]);

  return (
    <BookTransitionContext.Provider
      value={{
        cacheBookList,
        getCachedBookList,
        getCachedBook,
        navigateToBook,
        navigateToList,
        completeTransitionForRoute,
      }}
    >
      {children}
    </BookTransitionContext.Provider>
  );
}

export function useBookTransition(): BookTransitionContextValue {
  const ctx = useContext(BookTransitionContext);
  if (!ctx) {
    throw new Error(
      "useBookTransition must be used within ReadingJournalTransitionProvider"
    );
  }
  return ctx;
}
