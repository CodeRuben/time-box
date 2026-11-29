import { Archive, BookOpenText, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BookStatus, BookSummaryView } from "@/lib/reading-journal-types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { BookTable } from "./book-table";

interface BookStatusSectionProps {
  title: string;
  status: BookStatus;
  books: BookSummaryView[];
  showFinishedOn?: boolean;
  paginated?: boolean;
  onOpenTags: (book: BookSummaryView) => void;
}

const SECTION_MEDALLIONS: Record<
  BookStatus,
  { icon: typeof BookOpenText; bg: string; iconColor: string }
> = {
  reading: {
    icon: BookOpenText,
    bg: "bg-sky-500/12 ring-1 ring-sky-500/25 dark:bg-sky-400/15",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  finished: {
    icon: Trophy,
    bg: "bg-amber-500/12 ring-1 ring-amber-500/25 dark:bg-amber-400/15",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  abandoned: {
    icon: Archive,
    bg: "bg-slate-500/12 ring-1 ring-slate-500/25 dark:bg-slate-400/15",
    iconColor: "text-slate-600 dark:text-slate-400",
  },
};

export function BookStatusSection({
  title,
  status,
  books,
  showFinishedOn = false,
  paginated = true,
  onOpenTags,
}: BookStatusSectionProps) {
  if (books.length === 0) {
    return null;
  }

  const medallion = SECTION_MEDALLIONS[status];
  const MedallionIcon = medallion.icon;

  return (
    <section>
      <Card className="gap-0 py-0">
        <CardHeader className="px-4 pt-5 pb-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "inline-flex size-7 items-center justify-center rounded-lg",
                medallion.bg
              )}
            >
              <MedallionIcon className={cn("size-4", medallion.iconColor)} aria-hidden />
            </span>
            <h2 className="text-xl font-semibold text-foreground">{title}</h2>
            <span className="relative font-mono text-xs font-medium tabular-nums text-muted-foreground">
              {String(books.length).padStart(2, "0")}
              <span className="sr-only">
                {books.length === 1 ? " book" : " books"}
              </span>
            </span>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-5 sm:px-6">
          <BookTable
            books={books}
            status={status}
            showFinishedOn={showFinishedOn}
            paginated={paginated}
            onOpenTags={onOpenTags}
          />
        </CardContent>
      </Card>
    </section>
  );
}
