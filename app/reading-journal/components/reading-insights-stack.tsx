"use client";

import { useMemo, useState } from "react";
import { Feather, Star, Tag, TrendingUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getBookAuthorStats,
  getBookTagStats,
  getMonthlyFinishedPages,
  getRatingDistribution,
  getUndatedFinishedPages,
} from "@/lib/book-year-recap";
import type { BookSummaryView } from "@/lib/reading-journal-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function pinSelectedBeyondTopN<T extends { key: string }>(
  stats: T[],
  selectedKeys: string[],
  limit: number
): T[] {
  const top = stats.slice(0, limit);
  const selected = new Set(selectedKeys);
  const topKeys = new Set(top.map((stat) => stat.key));
  const selectedMissing = stats.filter(
    (stat) => selected.has(stat.key) && !topKeys.has(stat.key)
  );
  return [...top, ...selectedMissing];
}

interface ReadingInsightsStackProps {
  books: BookSummaryView[];
  year: number;
  selectedTagKeys: string[];
  onToggleTag: (key: string) => void;
  selectedAuthorKeys: string[];
  onToggleAuthor: (key: string) => void;
  onClearAuthors: () => void;
}

export function ReadingInsightsStack({
  books,
  year,
  selectedTagKeys,
  onToggleTag,
  selectedAuthorKeys,
  onToggleAuthor,
  onClearAuthors,
}: ReadingInsightsStackProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const monthly = useMemo(
    () => getMonthlyFinishedPages(books, year),
    [books, year]
  );
  const ratings = useMemo(() => getRatingDistribution(books), [books]);
  const tagStats = useMemo(() => getBookTagStats(books), [books]);
  const authorStats = useMemo(() => getBookAuthorStats(books), [books]);
  const undatedFinishedPages = useMemo(
    () => getUndatedFinishedPages(books),
    [books]
  );

  const maxMonthlyPages = Math.max(1, ...monthly.map((month) => month.pages));
  const maxRatingCount = Math.max(1, ...ratings.map((bucket) => bucket.count));
  const activeMonth = hoveredMonth !== null ? monthly[hoveredMonth] : null;
  const visibleTags = useMemo(
    () => pinSelectedBeyondTopN(tagStats, selectedTagKeys, 6),
    [selectedTagKeys, tagStats]
  );
  const visibleAuthors = useMemo(
    () => pinSelectedBeyondTopN(authorStats, selectedAuthorKeys, 8),
    [authorStats, selectedAuthorKeys]
  );

  return (
    <div className="space-y-6 lg:col-span-4">
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row items-center justify-between px-5 pt-4 pb-2.5">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" aria-hidden />
            <CardTitle className="text-sm font-semibold">
              Pages finished
            </CardTitle>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
            {activeMonth
              ? `${activeMonth.label}: ${activeMonth.pages.toLocaleString()}p`
              : year}
          </span>
        </CardHeader>
        <CardContent className="px-5 pb-4">
          <div className="flex h-24 items-end gap-1.5">
            {monthly.map((month, index) => (
              <button
                key={month.label}
                type="button"
                onMouseEnter={() => setHoveredMonth(index)}
                onMouseLeave={() => setHoveredMonth(null)}
                onFocus={() => setHoveredMonth(index)}
                onBlur={() => setHoveredMonth(null)}
                aria-label={`${month.label}: ${month.pages.toLocaleString()} pages from books finished`}
                className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div
                  className={cn(
                    "w-full rounded-t-[3px] transition-colors",
                    month.pages === 0
                      ? "bg-muted"
                      : hoveredMonth === index
                        ? "bg-primary"
                        : "bg-primary/65 group-hover:bg-primary"
                  )}
                  style={{
                    height:
                      month.pages === 0
                        ? "4px"
                        : `${Math.max(10, Math.round((month.pages / maxMonthlyPages) * 100))}%`,
                  }}
                />
                <span className="font-mono text-[9px] text-muted-foreground">
                  {month.label[0]}
                </span>
              </button>
            ))}
          </div>
          {undatedFinishedPages > 0 && (
            <p className="mt-2 font-mono text-[10px] text-muted-foreground">
              {undatedFinishedPages.toLocaleString()}p from finished books
              without a finish date
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <Star
              className="size-4 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
              aria-hidden
            />
            <CardTitle className="text-sm font-semibold">Ratings</CardTitle>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">
            all books
          </span>
        </CardHeader>
        <CardContent className="space-y-2 px-5 pb-4">
          {ratings.map((bucket) => (
            <div
              key={bucket.label}
              className="flex items-center gap-2 font-mono text-[11px]"
            >
              <span className="w-20 text-muted-foreground">{bucket.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-amber-500 dark:bg-amber-400"
                  style={{
                    width: `${Math.round((bucket.count / maxRatingCount) * 100)}%`,
                  }}
                />
              </div>
              <span className="w-4 text-right tabular-nums text-foreground">
                {bucket.count}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {tagStats.length > 0 && (
        <Card className="gap-0 py-0">
          <CardHeader className="flex flex-row items-center justify-between px-5 pt-4 pb-3">
            <div className="flex items-center gap-2">
              <Tag className="size-4 text-primary" aria-hidden />
              <CardTitle className="text-sm font-semibold">Tags</CardTitle>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">
              click to filter
            </span>
          </CardHeader>
          <CardContent className="space-y-1.5 px-5 pb-4">
            {visibleTags.map((tag) => {
              const active = selectedTagKeys.includes(tag.key);
              return (
                <button
                  key={tag.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleTag(tag.key)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/12 text-primary ring-1 ring-primary/30"
                      : "hover:bg-muted/60"
                  )}
                >
                  <span className="font-medium">#{tag.name}</span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {tag.count} bk ·{" "}
                    {tag.avgRating !== null ? `${tag.avgRating.toFixed(1)}★` : "—"}
                  </span>
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}

      {authorStats.length > 0 && (
        <Card className="gap-0 py-0">
          <CardHeader className="flex flex-row items-center justify-between px-5 pt-4 pb-3">
            <div className="flex items-center gap-2">
              <Feather className="size-4 text-primary" aria-hidden />
              <CardTitle className="text-sm font-semibold">
                Top authors
              </CardTitle>
            </div>
            {selectedAuthorKeys.length > 0 ? (
              <button
                type="button"
                onClick={onClearAuthors}
                className="cursor-pointer font-mono text-[10px] text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                clear ({selectedAuthorKeys.length})
              </button>
            ) : (
              <span className="font-mono text-[10px] text-muted-foreground">
                click to filter
              </span>
            )}
          </CardHeader>
          <CardContent className="px-5 pb-4">
            <div className="flex flex-wrap gap-1.5">
              {visibleAuthors.map((author) => {
                const active = selectedAuthorKeys.includes(author.key);
                return (
                  <button
                    key={author.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleAuthor(author.key)}
                    className={cn(
                      "inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs outline-none transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:active:scale-100",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:border-foreground/30 hover:bg-muted/60"
                    )}
                  >
                    <span className="truncate font-medium">{author.name}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {author.count}
                    </span>
                    {active && <X className="size-3 shrink-0" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
