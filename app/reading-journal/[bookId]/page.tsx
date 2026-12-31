"use client";

import { useLayoutEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FeatureGate } from "../../components/feature-gate";
import { findVisibleBookCover, useBookTransition } from "../components/book-transition-context";
import {
  BOOK_DETAIL_COVER_GRID_CLASS,
  BookDetailCover,
  BookInfoHeader,
} from "./components/book-info-header";
import { BookNotes } from "./components/book-notes";
import { EntriesSection } from "./components/entries-section";
import { ProgressBar } from "./components/progress-bar";
import { ReadingDaysGrid } from "./components/reading-days-grid";
import { useBookDetail } from "../hooks/use-book-detail";
import { isPlainLeftClick } from "@/lib/view-transition";

function BookNotFoundCard() {
  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Book not found</CardTitle>
            <CardDescription>
              This book doesn&rsquo;t exist or isn&rsquo;t in your journal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/reading-journal">Back to all books</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BookDetailContent({ bookId }: { bookId: string }) {
  const { getCachedBook, navigateToList, completeTransitionForRoute } =
    useBookTransition();
  const {
    isLoading,
    book,
    notFound,
    updateBook,
    updateNotes,
    isSavingNotes,
    notesSaved,
    tickDay,
    untickDay,
    deleteBook,
    saveEntry,
    deleteEntry,
    addTag,
    removeTag,
    isUpdatingTags,
  } = useBookDetail(bookId);

  const cachedSummary = getCachedBook(bookId);
  const cover = book ?? cachedSummary;

  useLayoutEffect(() => {
    if (isLoading && !cover) return;
    completeTransitionForRoute(
      `/reading-journal/${bookId}`,
      cover ? findVisibleBookCover(bookId) : null
    );
  }, [bookId, completeTransitionForRoute, cover, isLoading]);

  if (isLoading && !cover) {
    return <LoadingScreen />;
  }

  if (!isLoading && (notFound || !book)) {
    return <BookNotFoundCard />;
  }

  if (!cover) {
    return <BookNotFoundCard />;
  }

  const isToRead = cover.status === "to-read";

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/reading-journal"
          onClick={(event) => {
            if (!isPlainLeftClick(event)) return;
            event.preventDefault();
            navigateToList();
          }}
          className="inline-flex items-center gap-1 text-sm text-(color:--journal-muted-ink) hover:text-(color:--journal-ink)"
        >
          <ArrowLeft className="size-4" />
          All books
        </Link>

        <Card className="gap-0 py-0 shadow-sm">
          <CardContent className="space-y-8 px-4 py-5 sm:px-6">
            <div
              className={
                isToRead
                  ? ""
                  : "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_auto]"
              }
            >
              <div className={BOOK_DETAIL_COVER_GRID_CLASS}>
                <BookDetailCover
                  bookId={cover.id}
                  title={cover.title}
                  coverUrl={cover.coverUrl}
                />
                {book ? (
                  <BookInfoHeader
                    book={book}
                    onUpdate={updateBook}
                    onDelete={deleteBook}
                    onAddTag={addTag}
                    onRemoveTag={removeTag}
                    isUpdatingTags={isUpdatingTags}
                  />
                ) : null}
              </div>
              {book && !isToRead ? (
                <ReadingDaysGrid
                  readingDays={book.readingDays}
                  onTick={tickDay}
                  onUntick={untickDay}
                />
              ) : null}
            </div>

            {book ? (
              <>
                {!isToRead ? (
                  <ProgressBar
                    currentPage={book.currentPage}
                    totalPages={book.totalPages}
                  />
                ) : null}

                <div className="border-t border-border pt-8">
                  <BookNotes
                    notes={book.notes}
                    onChange={updateNotes}
                    isSaving={isSavingNotes}
                    isSaved={notesSaved}
                  />
                </div>

                {!isToRead ? (
                  <div className="border-t border-border pt-8">
                    <EntriesSection
                      entries={book.entries}
                      latestKnownPage={book.currentPage}
                      onSave={saveEntry}
                      onDelete={deleteEntry}
                    />
                  </div>
                ) : null}
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function BookDetailPage() {
  const params = useParams<{ bookId: string }>();
  const bookId = Array.isArray(params.bookId) ? params.bookId[0] : params.bookId;

  return (
    <FeatureGate featureKey="reading-journal">
      <BookDetailContent bookId={bookId} />
    </FeatureGate>
  );
}
