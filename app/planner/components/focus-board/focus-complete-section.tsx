"use client";

import type { DragEvent } from "react";
import { Check, RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  FocusItemStatus,
  FocusListItem,
  FocusListSubitem,
} from "@/lib/focus-list";
import {
  completeRowEnterAnimation,
  getFocusSourceTypeLabel,
} from "./constants";
import { FocusItemSubitemTrigger } from "./focus-item-subitem-trigger";

interface CompleteRowProps {
  item: FocusListItem;
  label: string;
  subitems: FocusListSubitem[];
  description?: string;
  isDropTarget: boolean;
  isEntering?: boolean;
  onReopen: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onDragEnter: () => void;
  onDrop: (event: DragEvent) => void;
}

function CompleteRow({
  item,
  label,
  subitems,
  description,
  isDropTarget,
  isEntering = false,
  onReopen,
  onRemove,
  onDragEnter,
  onDrop,
}: CompleteRowProps) {
  const sourceLabel = getFocusSourceTypeLabel(item.source.type);
  const sourceShownBesideTitle =
    subitems.length === 0 &&
    item.source.type !== "brain_dump" &&
    item.source.type !== "custom";

  return (
    <div
      onDragEnter={onDragEnter}
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      className={cn(
        "group relative flex min-h-[3.5rem] items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-[border-color,background-color] duration-150 ease-out motion-reduce:transition-none",
        isEntering && completeRowEnterAnimation,
        isDropTarget
          ? "border-primary/40 bg-primary/[0.06]"
          : "border-border/50 bg-muted/35 hover:border-border hover:bg-muted/60 dark:border-muted-foreground/15 dark:bg-muted/40 dark:hover:bg-muted/70"
      )}
    >
      <button
        type="button"
        onClick={() => onReopen(item.id)}
        aria-label={`Reopen ${label}`}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-green-500/15 text-green-600 transition-transform duration-150 ease-out will-change-transform active:scale-90 motion-reduce:transition-none dark:bg-green-400/15 dark:text-green-400"
      >
        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="min-w-0 flex-1 truncate text-sm font-medium leading-snug text-muted-foreground line-through decoration-muted-foreground/45">
            {label}
          </p>
          <FocusItemSubitemTrigger
            item={item}
            label={label}
            subitems={subitems}
            description={description}
            className="shrink-0"
          />
        </div>
        {sourceShownBesideTitle ? null : (
          <p className="mt-0.5 text-[11px] text-muted-foreground/80">
            {sourceLabel}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onReopen(item.id)}
          className="h-8 w-8 cursor-pointer text-muted-foreground hover:text-foreground"
          aria-label={`Undo ${label}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onRemove(item.id)}
          className="h-8 w-8 cursor-pointer text-muted-foreground/60 hover:text-destructive"
          aria-label={`Remove ${label}`}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

interface CompleteSectionProps {
  items: FocusListItem[];
  getItemLabel: (item: FocusListItem) => string;
  getItemSubitems: (item: FocusListItem) => FocusListSubitem[];
  getItemDescription?: (item: FocusListItem) => string | undefined;
  enteringCompleteIds: Set<string>;
  dropTargetIndex: number | null;
  onDropAtIndex: (status: FocusItemStatus, index: number, event: DragEvent) => void;
  onDragEnterIndex: (index: number) => void;
  onReopen: (itemId: string) => void;
  onRemove: (itemId: string) => void;
}

export function CompleteSection({
  items,
  getItemLabel,
  getItemSubitems,
  getItemDescription,
  enteringCompleteIds,
  dropTargetIndex,
  onDropAtIndex,
  onDragEnterIndex,
  onReopen,
  onRemove,
}: CompleteSectionProps) {
  return (
    <section aria-label="Completed column" className="flex flex-col gap-2">
      {items.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground dark:border-muted-foreground/30">
          Nothing completed yet.
        </div>
      ) : (
        <div
          className="space-y-2"
          onDragEnter={() => onDragEnterIndex(0)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => onDropAtIndex("complete", 0, event)}
        >
          {items.map((item, index) => (
            <CompleteRow
              key={item.id}
              item={item}
              label={getItemLabel(item)}
              subitems={getItemSubitems(item)}
              description={getItemDescription?.(item)}
              isDropTarget={dropTargetIndex === index}
              isEntering={enteringCompleteIds.has(item.id)}
              onReopen={onReopen}
              onRemove={onRemove}
              onDragEnter={() => onDragEnterIndex(index)}
              onDrop={(event) => onDropAtIndex("complete", index, event)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
