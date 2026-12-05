"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  setFocusListItemStatus,
  type FocusListItem,
} from "@/lib/focus-list";
import { COMPLETE_EXIT_MS } from "@/app/planner/components/focus-board/constants";

const COMPLETE_ENTER_MS = 150;

export function useFocusCompleteAnimation(
  onPersistComplete: (itemId: string) => void,
  prefersReducedMotion: boolean
) {
  const [exitingTodoSnapshots, setExitingTodoSnapshots] = useState<
    Map<string, FocusListItem>
  >(new Map());
  const exitingTodoSnapshotsRef = useRef(exitingTodoSnapshots);
  const [enteringCompleteIds, setEnteringCompleteIds] = useState<Set<string>>(
    new Set()
  );
  const enterTimeoutsRef = useRef<Map<string, number>>(new Map());
  const exitTimeoutsRef = useRef<Map<string, number>>(new Map());

  const replaceExitingSnapshots = useCallback(
    (next: Map<string, FocusListItem>) => {
      exitingTodoSnapshotsRef.current = next;
      setExitingTodoSnapshots(next);
    },
    []
  );

  const clearEnterTimeout = useCallback((itemId: string) => {
    const timeout = enterTimeoutsRef.current.get(itemId);
    if (timeout) {
      clearTimeout(timeout);
      enterTimeoutsRef.current.delete(itemId);
    }
  }, []);

  const clearExitTimeout = useCallback((itemId: string) => {
    const timeout = exitTimeoutsRef.current.get(itemId);
    if (timeout) {
      clearTimeout(timeout);
      exitTimeoutsRef.current.delete(itemId);
    }
  }, []);

  const scheduleEnterAnimation = useCallback(
    (itemId: string) => {
      if (prefersReducedMotion) {
        return;
      }

      clearEnterTimeout(itemId);
      setEnteringCompleteIds((previous) => new Set(previous).add(itemId));

      const timeout = window.setTimeout(() => {
        setEnteringCompleteIds((previous) => {
          const next = new Set(previous);
          next.delete(itemId);
          return next;
        });
        enterTimeoutsRef.current.delete(itemId);
      }, COMPLETE_ENTER_MS);

      enterTimeoutsRef.current.set(itemId, timeout);
    },
    [clearEnterTimeout, prefersReducedMotion]
  );

  useEffect(() => {
    const enterTimeouts = enterTimeoutsRef.current;
    const exitTimeouts = exitTimeoutsRef.current;
    return () => {
      for (const timeout of enterTimeouts.values()) {
        clearTimeout(timeout);
      }
      for (const timeout of exitTimeouts.values()) {
        clearTimeout(timeout);
      }
      enterTimeouts.clear();
      exitTimeouts.clear();
    };
  }, []);

  const finishExit = useCallback(
    (itemId: string) => {
      if (!exitingTodoSnapshotsRef.current.has(itemId)) {
        return;
      }

      clearExitTimeout(itemId);
      const next = new Map(exitingTodoSnapshotsRef.current);
      next.delete(itemId);
      replaceExitingSnapshots(next);
      scheduleEnterAnimation(itemId);
    },
    [clearExitTimeout, replaceExitingSnapshots, scheduleEnterAnimation]
  );

  const handleStartComplete = useCallback(
    (itemId: string, items: FocusListItem[]) => {
      const item = items.find((entry) => entry.id === itemId);
      if (!item) {
        return;
      }

      onPersistComplete(itemId);

      if (prefersReducedMotion) {
        return;
      }

      const next = new Map(exitingTodoSnapshotsRef.current);
      next.set(itemId, item);
      replaceExitingSnapshots(next);

      clearExitTimeout(itemId);
      const timeout = window.setTimeout(() => {
        finishExit(itemId);
      }, COMPLETE_EXIT_MS);
      exitTimeoutsRef.current.set(itemId, timeout);
    },
    [
      clearExitTimeout,
      finishExit,
      onPersistComplete,
      prefersReducedMotion,
      replaceExitingSnapshots,
    ]
  );

  const releaseExitingSnapshots = useCallback(() => {
    for (const itemId of exitingTodoSnapshotsRef.current.keys()) {
      finishExit(itemId);
    }
  }, [finishExit]);

  const getTodoDisplayItems = useCallback(
    (items: FocusListItem[]) => {
      const todoItems = items.filter((item) => item.status === "todo");
      const todoIds = new Set(todoItems.map((item) => item.id));

      const exitingItems = [...exitingTodoSnapshots.values()].filter(
        (item) => !todoIds.has(item.id)
      );

      return [...todoItems, ...exitingItems];
    },
    [exitingTodoSnapshots]
  );

  const isExiting = useCallback(
    (itemId: string) => exitingTodoSnapshots.has(itemId),
    [exitingTodoSnapshots]
  );

  return {
    enteringCompleteIds,
    getTodoDisplayItems,
    handleStartComplete,
    handleExitAnimationEnd: finishExit,
    isExiting,
    releaseExitingSnapshots,
  };
}

export function persistFocusItemComplete(
  items: FocusListItem[],
  itemId: string
): FocusListItem[] {
  return setFocusListItemStatus(items, itemId, "complete");
}
