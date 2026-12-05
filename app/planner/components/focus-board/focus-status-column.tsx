"use client";

import { useMemo, type ReactNode } from "react";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import type { FocusListItem, FocusListSubitem } from "@/lib/focus-list";
import { FocusBoardItemRow } from "./focus-board-item-row";
import { SortableFocusBoardItemRow } from "./sortable-focus-board-item-row";
import { STATUS_LABELS } from "./constants";

interface FocusStatusColumnProps {
  items: FocusListItem[];
  todoDisplayItems: FocusListItem[];
  getItemLabel: (item: FocusListItem) => string;
  getItemSubitems: (item: FocusListItem) => FocusListSubitem[];
  getItemDescription?: (item: FocusListItem) => string | undefined;
  isExiting: (itemId: string) => boolean;
  prefersReducedMotion?: boolean;
  onReopen: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onStartComplete: (itemId: string) => void;
  onExitAnimationEnd: (itemId: string) => void;
  footer?: ReactNode;
}

export function FocusStatusColumn({
  items,
  todoDisplayItems,
  getItemLabel,
  getItemSubitems,
  getItemDescription,
  isExiting,
  prefersReducedMotion = false,
  onReopen,
  onRemove,
  onStartComplete,
  onExitAnimationEnd,
  footer,
}: FocusStatusColumnProps) {
  const exitingItems = useMemo(() => {
    const itemIds = new Set(items.map((item) => item.id));
    return todoDisplayItems.filter((item) => !itemIds.has(item.id));
  }, [items, todoDisplayItems]);

  const sortableIds = useMemo(() => items.map((item) => item.id), [items]);

  return (
    <section
      aria-label={`${STATUS_LABELS.todo} column`}
      className="flex flex-col gap-2.5"
    >
      <div className="space-y-2">
        {items.length === 0 && exitingItems.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground dark:border-muted-foreground/30">
            All tasks completed for today.
          </div>
        ) : (
          <SortableContext
            items={sortableIds}
            strategy={verticalListSortingStrategy}
          >
            {items.map((item) => (
              <SortableFocusBoardItemRow
                key={item.id}
                item={item}
                label={getItemLabel(item)}
                subitems={getItemSubitems(item)}
                description={getItemDescription?.(item)}
                isExiting={isExiting(item.id)}
                prefersReducedMotion={prefersReducedMotion}
                onStartComplete={onStartComplete}
                onExitAnimationEnd={onExitAnimationEnd}
                onReopen={onReopen}
                onRemove={onRemove}
              />
            ))}
          </SortableContext>
        )}
        {exitingItems.map((item) => (
          <FocusBoardItemRow
            key={item.id}
            item={item}
            label={getItemLabel(item)}
            subitems={getItemSubitems(item)}
            description={getItemDescription?.(item)}
            isExiting
            prefersReducedMotion={prefersReducedMotion}
            onStartComplete={onStartComplete}
            onExitAnimationEnd={onExitAnimationEnd}
            onReopen={onReopen}
            onRemove={onRemove}
          />
        ))}
        {footer}
      </div>
    </section>
  );
}
