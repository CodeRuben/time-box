"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import type { AutosaveStatus } from "@/lib/autosave-status";
import { AUTOSAVE_DEBOUNCE_MS } from "@/lib/autosave-debounce";
import { createSaveQueue } from "@/lib/save-queue";
import {
  getDefaultPinnedNotesData,
  hydratePinnedNotesData,
  type PinnedNotesData,
} from "@/lib/pinned-notes";

const LOCAL_STORAGE_KEY = "planner-pinned-notes";
const PINNED_NOTES_API_PATH = "/api/planner/pinned-notes";
const SAVED_INDICATOR_RESET_MS = 2500;

type StorageMode = "local" | "account";
type CacheIdentity = string;

const pinnedNotesSaveQueue = createSaveQueue();
const dataCache = new Map<CacheIdentity, PinnedNotesData>();
let lastActiveIdentity: CacheIdentity | null = null;

function getStorageMode(
  status: "authenticated" | "loading" | "unauthenticated"
): StorageMode | null {
  if (status === "loading") return null;
  return status === "authenticated" ? "account" : "local";
}

function getCacheIdentity(
  mode: StorageMode,
  userId: string | null
): CacheIdentity {
  return mode === "account"
    ? `pinned:account:${userId ?? "unknown"}`
    : "pinned:local";
}

function clearOtherIdentities(activeIdentity: CacheIdentity): void {
  if (lastActiveIdentity === activeIdentity) return;
  lastActiveIdentity = activeIdentity;
  for (const key of dataCache.keys()) {
    if (key !== activeIdentity) {
      dataCache.delete(key);
    }
  }
  pinnedNotesSaveQueue.purgeWritesExcept(activeIdentity);
}

function loadLocalPinnedNotes(): PinnedNotesData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return hydratePinnedNotesData(JSON.parse(raw));
  } catch (error) {
    console.error("Failed to load pinned notes from localStorage:", error);
    return null;
  }
}

function saveLocalPinnedNotes(data: PinnedNotesData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    LOCAL_STORAGE_KEY,
    JSON.stringify({ ...data, lastSaved: new Date().toISOString() })
  );
}

async function loadAccountPinnedNotes(): Promise<PinnedNotesData | null> {
  const response = await fetch(PINNED_NOTES_API_PATH, {
    cache: "no-store",
    credentials: "same-origin",
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Failed to load pinned notes from account");
  }

  const payload = (await response.json()) as { data?: unknown };
  return hydratePinnedNotesData(payload.data);
}

async function saveAccountPinnedNotes(data: PinnedNotesData): Promise<void> {
  const response = await fetch(PINNED_NOTES_API_PATH, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ data }),
  });

  if (!response.ok) {
    throw new Error("Failed to save pinned notes to account");
  }
}

function flushPinnedNotes(
  identity: CacheIdentity,
  mode: StorageMode,
  data: PinnedNotesData
): void {
  dataCache.set(identity, data);

  if (mode === "local") {
    try {
      saveLocalPinnedNotes(data);
    } catch (error) {
      console.error("Failed to save pinned notes to localStorage:", error);
    }
    return;
  }

  void pinnedNotesSaveQueue
    .enqueueWrite(identity, () => saveAccountPinnedNotes(data))
    .catch((error) => {
      console.error("Failed to persist pinned notes:", error);
    });
}

export function usePinnedNotesStorage() {
  const { status, data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const storageMode = getStorageMode(status);
  const identity =
    storageMode === null ? null : getCacheIdentity(storageMode, userId);

  if (identity !== null) {
    clearOtherIdentities(identity);
  }

  const cached = identity ? dataCache.get(identity) : undefined;
  const [data, setData] = useState<PinnedNotesData>(
    () => cached ?? getDefaultPinnedNotesData()
  );
  const [isLoading, setIsLoading] = useState(!cached);
  const [autosaveStatus, setAutosaveStatus] =
    useState<AutosaveStatus>("idle");

  const dataRef = useRef<PinnedNotesData>(data);
  const versionRef = useRef(0);
  const persistIdRef = useRef(0);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const currentModeRef = useRef<StorageMode | null>(null);
  const currentIdentityRef = useRef<CacheIdentity | null>(null);
  const hasUnsavedChangesRef = useRef(false);

  const clearSavedReset = useCallback(() => {
    if (savedResetTimeoutRef.current) {
      clearTimeout(savedResetTimeoutRef.current);
      savedResetTimeoutRef.current = null;
    }
  }, []);

  const scheduleResetToIdle = useCallback(() => {
    clearSavedReset();
    savedResetTimeoutRef.current = setTimeout(() => {
      setAutosaveStatus("idle");
      savedResetTimeoutRef.current = null;
    }, SAVED_INDICATOR_RESET_MS);
  }, [clearSavedReset]);

  useEffect(() => {
    if (!storageMode || !identity) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    // Flush any pending unsaved edits for the previous identity before switching.
    if (
      hasUnsavedChangesRef.current &&
      currentIdentityRef.current &&
      currentModeRef.current &&
      currentIdentityRef.current !== identity
    ) {
      flushPinnedNotes(
        currentIdentityRef.current,
        currentModeRef.current,
        dataRef.current
      );
      hasUnsavedChangesRef.current = false;
    }

    const cachedData = dataCache.get(identity);
    currentModeRef.current = storageMode;
    currentIdentityRef.current = identity;

    // Reset immediately on uncached identity switches so a previous user's
    // notes are never displayed or edited under the new identity.
    const initialData = cachedData ?? getDefaultPinnedNotesData();
    setData(initialData);
    dataRef.current = initialData;
    setIsLoading(!cachedData);

    let cancelled = false;
    const loadStartedAtVersion = versionRef.current;

    const load = async () => {
      try {
        const pending = pinnedNotesSaveQueue.waitForWrites(identity);
        if (pending) await pending;
        if (cancelled) return;

        const loaded =
          storageMode === "account"
            ? await loadAccountPinnedNotes()
            : loadLocalPinnedNotes();

        if (cancelled || versionRef.current !== loadStartedAtVersion) return;

        const next = loaded ?? getDefaultPinnedNotesData();
        setData(next);
        dataRef.current = next;
        dataCache.set(identity, next);
      } catch (error) {
        console.error("Failed to hydrate pinned notes:", error);
        if (!cancelled && !cachedData) {
          const fallback = getDefaultPinnedNotesData();
          setData(fallback);
          dataRef.current = fallback;
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [identity, storageMode]);

  const scheduleSave = useCallback(() => {
    if (!storageMode || !identity) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    const id = ++persistIdRef.current;
    clearSavedReset();
    setAutosaveStatus("saving");

    saveTimeoutRef.current = setTimeout(() => {
      const snapshot = dataRef.current;
      hasUnsavedChangesRef.current = false;
      dataCache.set(identity, snapshot);
      saveTimeoutRef.current = null;

      const onSettled = (ok: boolean) => {
        if (id !== persistIdRef.current) return;
        if (ok) {
          setAutosaveStatus("saved");
          scheduleResetToIdle();
        } else {
          setAutosaveStatus("error");
        }
      };

      if (storageMode === "local") {
        try {
          saveLocalPinnedNotes(snapshot);
          onSettled(true);
        } catch (error) {
          console.error("Failed to save pinned notes to localStorage:", error);
          onSettled(false);
        }
        return;
      }

      void pinnedNotesSaveQueue
        .enqueueWrite(identity, () => saveAccountPinnedNotes(snapshot))
        .then(
          () => onSettled(true),
          (error) => {
            console.error("Failed to persist pinned notes:", error);
            onSettled(false);
          }
        );
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [identity, storageMode, clearSavedReset, scheduleResetToIdle]);

  const updateData = useCallback(
    (
      updater: PinnedNotesData | ((prev: PinnedNotesData) => PinnedNotesData)
    ) => {
      const next =
        typeof updater === "function" ? updater(dataRef.current) : updater;
      if (next === dataRef.current) return;

      versionRef.current += 1;
      dataRef.current = next;
      hasUnsavedChangesRef.current = true;
      if (identity) {
        dataCache.set(identity, next);
      }
      setData(next);
      scheduleSave();
    },
    [identity, scheduleSave]
  );

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      if (savedResetTimeoutRef.current) {
        clearTimeout(savedResetTimeoutRef.current);
        savedResetTimeoutRef.current = null;
      }
      if (
        hasUnsavedChangesRef.current &&
        currentModeRef.current &&
        currentIdentityRef.current
      ) {
        hasUnsavedChangesRef.current = false;
        flushPinnedNotes(
          currentIdentityRef.current,
          currentModeRef.current,
          dataRef.current
        );
      }
    };
  }, []);

  return { data, setData: updateData, isLoading, autosaveStatus };
}
