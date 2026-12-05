"use client";

import { FOCUS_STATUS_ORDER, type FocusItemStatus } from "@/lib/focus-list";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "./constants";

interface FocusBoardHeaderProps {
  activeTab: FocusItemStatus;
  onTabChange: (tab: FocusItemStatus) => void;
  todoCount: number;
  completeCount: number;
}

export function FocusBoardHeader({
  activeTab,
  onTabChange,
  todoCount,
  completeCount,
}: FocusBoardHeaderProps) {
  const total = todoCount + completeCount;
  const percent = total === 0 ? 0 : Math.round((completeCount / total) * 100);
  const isAllDone = total > 0 && completeCount === total;
  const counts: Record<FocusItemStatus, number> = {
    todo: todoCount,
    complete: completeCount,
  };

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Focus list status"
          className="relative grid grid-cols-2 rounded-lg bg-muted p-0.5"
        >
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-md bg-background shadow-xs transition-transform duration-200 ease-out-quint will-change-transform motion-reduce:transition-none",
              activeTab === "complete" && "translate-x-full"
            )}
          />

          {FOCUS_STATUS_ORDER.map((status) => {
            const isSelected = activeTab === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onTabChange(status)}
                className={cn(
                  "relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none",
                  isSelected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{STATUS_LABELS[status]}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.25 text-[10px] font-semibold tabular-nums",
                    status === "complete" && counts.complete > 0
                      ? "bg-green-500/15 text-green-700 dark:bg-green-400/15 dark:text-green-400"
                      : isSelected
                        ? "bg-muted text-foreground"
                        : "bg-background/60 text-muted-foreground"
                  )}
                >
                  {counts[status]}
                </span>
              </button>
            );
          })}
        </div>

        <span
          className={cn(
            "font-mono text-xs font-medium tabular-nums transition-colors duration-200",
            isAllDone
              ? "text-green-600 dark:text-green-400"
              : "text-muted-foreground"
          )}
        >
          {percent}% done
        </span>
      </div>

      <div
        className="h-1 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Focus list completion"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full w-full origin-left rounded-full transition-transform duration-200 ease-out-quint will-change-transform motion-reduce:transition-none",
            isAllDone ? "bg-green-600 dark:bg-green-400" : "bg-primary"
          )}
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>
    </div>
  );
}
