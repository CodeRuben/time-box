"use client";

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { isHistoryBook } from "@/lib/reading-journal-types";
import { FeatureGate } from "../components/feature-gate";
import { AddBookDialog, type AddBookStatus } from "./components/add-book-dialog";
import { BookTagFilter } from "./components/book-tag-filter";
import { useBookTransition } from "./components/book-transition-context";
import { CurrentlyReadingHero } from "./components/currently-reading-hero";
import { ManageBookTagsDialog } from "./components/manage-book-tags-dialog";
import { ReadingHistoryCard } from "./components/reading-history-card";
import { ReadingInsightsStack } from "./components/reading-insights-stack";
import { ToReadCard } from "./components/to-read-card";
import { YearRecap } from "./components/year-recap";
import { useBookList } from "./hooks/use-book-list";

function subscribeNoop() {
  return () => undefined;
}

function getClientCurrentYear() {
  return new Date().getFullYear();
}

function getServerCurrentYear() {
  return new Date().getUTCFullYear();
}

function ReadingJournalContent() {
  const { cacheBookList, getCachedBookList, completeTransitionForRoute } =
    useBookTransition();
  const {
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
  } = useBookList(getCachedBookList());
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [addDialogDefaultStatus, setAddDialogDefaultStatus] =
    useState<AddBookStatus>("reading");
  const editingBook = books.find((book) => book.id === editingBookId) ?? null;
  const currentYear = useSyncExternalStore(
    subscribeNoop,
    getClientCurrentYear,
    getServerCurrentYear
  );
  const readingBooks = useMemo(
    () => books.filter((book) => book.status === "reading"),
    [books]
  );
  const historyBooks = useMemo(
    () => filteredBooks.filter(isHistoryBook),
    [filteredBooks]
  );
  const toReadBooks = useMemo(
    () => filteredBooks.filter((book) => book.status === "to-read"),
    [filteredBooks]
  );

  const openAddDialog = (defaultStatus: AddBookStatus = "reading") => {
    setAddDialogDefaultStatus(defaultStatus);
    setAddDialogOpen(true);
  };

  useEffect(() => {
    if (!isLoading) {
      cacheBookList(books);
    }
  }, [books, cacheBookList, isLoading]);

  useLayoutEffect(() => {
    if (isLoading) return;
    completeTransitionForRoute("/reading-journal", null);
  }, [completeTransitionForRoute, isLoading]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 lg:mb-8">
          <div>
            <h1 className="text-[32px] font-bold leading-tight text-foreground">
              Books
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track what you read, day by day.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <BookTagFilter
              tags={availableTags}
              selectedKeys={selectedTagKeys}
              onToggle={toggleTagFilter}
              onClear={clearTagFilters}
            />
            <Button onClick={() => openAddDialog("reading")}>
              <Plus className="h-4 w-4" />
              Add book
            </Button>
          </div>
        </div>

        {books.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border bg-card py-16 text-center">
            <p className="text-muted-foreground">
              Track what you read, day by day.
            </p>
            <Button onClick={() => openAddDialog("reading")}>
              <Plus className="h-4 w-4" />
              Add your first book
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <CurrentlyReadingHero
                books={readingBooks}
                onAddBook={() => openAddDialog("reading")}
              />
              <YearRecap books={books} currentYear={currentYear} />
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:items-stretch">
              <ReadingInsightsStack
                books={books}
                selectedTagKeys={selectedTagKeys}
                onToggleTag={toggleTagFilter}
                selectedAuthorKeys={selectedAuthorKeys}
                onToggleAuthor={toggleAuthorFilter}
                onClearAuthors={clearAuthorFilters}
              />
              <div className="lg:relative lg:col-span-8">
                <div className="lg:absolute lg:inset-0">
                  <ReadingHistoryCard
                    books={historyBooks}
                    onOpenTags={(book) => setEditingBookId(book.id)}
                    hasActiveListFilter={hasActiveListFilter}
                    onClearListFilters={clearListFilters}
                  />
                </div>
              </div>
            </div>

            <ToReadCard
              books={toReadBooks}
              onOpenTags={(book) => setEditingBookId(book.id)}
              onStartReading={startReading}
              onAddToList={() => openAddDialog("to-read")}
              hasActiveListFilter={hasActiveListFilter}
              onClearListFilters={clearListFilters}
            />
          </div>
        )}
      </div>

      <AddBookDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onCreate={createBook}
        isCreating={isCreating}
        defaultStatus={addDialogDefaultStatus}
      />
      <ManageBookTagsDialog
        open={editingBookId !== null}
        bookTitle={editingBook?.title ?? ""}
        tags={editingBook?.tags ?? []}
        isUpdating={updatingTagBookId === editingBookId}
        onOpenChange={(open) => {
          if (!open) setEditingBookId(null);
        }}
        onAdd={(name) =>
          editingBookId ? addTag(editingBookId, name) : Promise.resolve()
        }
        onRemove={(tag) =>
          editingBookId ? removeTag(editingBookId, tag) : Promise.resolve()
        }
      />
    </div>
  );
}

export default function ReadingJournalPage() {
  return (
    <FeatureGate featureKey="reading-journal">
      <ReadingJournalContent />
    </FeatureGate>
  );
}
