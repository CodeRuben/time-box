"use client";

import {
  useCallback,
  useMemo,
  useState,
  type Dispatch,
  type DragEvent,
  type SetStateAction,
} from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import {
  addFocusListItem,
  FOCUS_STATUS_ORDER,
  getFocusListDragItemId,
  getFocusListItemLabel,
  getFocusListItemSubitems,
  getItemsByStatus,
  moveFocusListItem,
  removeFocusListItem,
  reorderFocusListItems,
  setFocusListItemStatus,
  type FocusItemStatus,
  type FocusListItem,
} from "@/lib/focus-list";
import type { FocusItemSource } from "@/lib/focus-item-source";
import type { BrainDumpPriorityCandidate } from "@/lib/parse-brain-dump-priorities";
import {
  persistFocusItemComplete,
  useFocusCompleteAnimation,
} from "@/hooks/use-focus-complete-animation";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { FocusBoardHeader } from "./focus-board-header";
import { FocusStatusColumn } from "./focus-status-column";
import { FocusBoardEmptyState } from "./focus-board-empty-state";
import { FocusBoardAddField } from "./focus-board-add-field";
import { CompleteSection } from "./focus-complete-section";

interface FocusBoardProps {
  items: FocusListItem[];
  onItemsChange: Dispatch<SetStateAction<FocusListItem[]>>;
  brainDumpCandidates: BrainDumpPriorityCandidate[];
}

export function FocusBoard({
  items,
  onItemsChange,
  brainDumpCandidates,
}: FocusBoardProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeTab, setActiveTab] = useState<FocusItemStatus>("todo");
  const [addDraft, setAddDraft] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handlePersistComplete = useCallback(
    (itemId: string) => {
      onItemsChange((current) => persistFocusItemComplete(current, itemId));
    },
    [onItemsChange]
  );

  const {
    enteringCompleteIds,
    getTodoDisplayItems,
    handleStartComplete,
    handleExitAnimationEnd,
    isExiting,
    releaseExitingSnapshots,
  } = useFocusCompleteAnimation(handlePersistComplete, prefersReducedMotion);

  const itemsByStatus = useMemo(
    () =>
      Object.fromEntries(
        FOCUS_STATUS_ORDER.map((status) => [
          status,
          getItemsByStatus(items, status),
        ])
      ) as Record<FocusItemStatus, FocusListItem[]>,
    [items]
  );

  const todoDisplayItems = useMemo(
    () => getTodoDisplayItems(items),
    [getTodoDisplayItems, items]
  );

  const completeDisplayItems = useMemo(
    () => itemsByStatus.complete.filter((item) => !isExiting(item.id)),
    [itemsByStatus.complete, isExiting]
  );

  const getItemLabel = useCallback(
    (item: FocusListItem) => getFocusListItemLabel(item),
    []
  );

  const getItemSubitems = useCallback(
    (item: FocusListItem) =>
      getFocusListItemSubitems(item, {
        brainDumpCandidates,
      }),
    [brainDumpCandidates]
  );

  const handleAddSource = useCallback(
    (source: FocusItemSource) => {
      onItemsChange((current) => addFocusListItem(current, source));
    },
    [onItemsChange]
  );

  const handleRemove = useCallback(
    (itemId: string) => {
      onItemsChange((current) => removeFocusListItem(current, itemId));
    },
    [onItemsChange]
  );

  const handleStartCompleteItem = useCallback(
    (itemId: string) => {
      handleStartComplete(itemId, items);
    },
    [handleStartComplete, items]
  );

  const handleReopen = useCallback(
    (itemId: string) => {
      onItemsChange((current) =>
        setFocusListItemStatus(current, itemId, "todo")
      );
    },
    [onItemsChange]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) {
        return;
      }

      onItemsChange((current) =>
        reorderFocusListItems(
          current,
          "todo",
          String(active.id),
          String(over.id)
        )
      );
    },
    [onItemsChange]
  );

  const handleTabChange = useCallback(
    (tab: FocusItemStatus) => {
      if (tab !== "todo") {
        releaseExitingSnapshots();
      }
      setActiveTab(tab);
    },
    [releaseExitingSnapshots]
  );

  const handleDropAtIndex = useCallback(
    (status: FocusItemStatus, targetIndex: number, event: DragEvent) => {
      event.preventDefault();

      const itemId = getFocusListDragItemId(event);
      if (!itemId) return;

      onItemsChange((current) =>
        moveFocusListItem(current, itemId, status, targetIndex)
      );
    },
    [onItemsChange]
  );

  const addField = (
    <FocusBoardAddField
      draft={addDraft}
      onDraftChange={setAddDraft}
      onAdd={handleAddSource}
    />
  );
  const isEmpty = items.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col rounded-md border border-input bg-card p-4 shadow-xs sm:p-5">
      <FocusBoardHeader
        activeTab={activeTab}
        onTabChange={handleTabChange}
        todoCount={todoDisplayItems.length}
        completeCount={completeDisplayItems.length}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto scrollbar-themed pr-1">
        {activeTab === "complete" ? (
          <CompleteSection
            items={itemsByStatus.complete}
            getItemLabel={getItemLabel}
            getItemSubitems={getItemSubitems}
            getItemDescription={() => undefined}
            enteringCompleteIds={enteringCompleteIds}
            dropTargetIndex={null}
            onDropAtIndex={handleDropAtIndex}
            onDragEnterIndex={() => {}}
            onReopen={handleReopen}
            onRemove={handleRemove}
          />
        ) : isEmpty ? (
          <FocusBoardEmptyState>{addField}</FocusBoardEmptyState>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <FocusStatusColumn
              items={itemsByStatus.todo}
              todoDisplayItems={todoDisplayItems}
              getItemLabel={getItemLabel}
              getItemSubitems={getItemSubitems}
              getItemDescription={() => undefined}
              isExiting={isExiting}
              prefersReducedMotion={prefersReducedMotion}
              onStartComplete={handleStartCompleteItem}
              onExitAnimationEnd={handleExitAnimationEnd}
              onReopen={handleReopen}
              onRemove={handleRemove}
              footer={addField}
            />
          </DndContext>
        )}
      </div>
    </div>
  );
}
