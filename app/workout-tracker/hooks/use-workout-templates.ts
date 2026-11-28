"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import type {
  WorkoutTemplateDto,
  WorkoutTemplateInput,
  WorkoutTemplatePatchInput,
} from "@/lib/workout-templates/types";

const API_PREFIX = "/api/workouts/templates";

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error || "Request failed";
  } catch {
    return "Request failed";
  }
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as T;
}

export function useWorkoutTemplates() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const isAuthLoading = status === "loading";

  const [templates, setTemplates] = useState<WorkoutTemplateDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Monotonic token invalidates in-flight GETs across mutations, sign-out, and newer reloads.
  const requestVersionRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const abortInFlightReload = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      requestVersionRef.current += 1;
      abortInFlightReload();
      setTemplates([]);
      setError(null);
      setIsLoading(false);
    }
  }, [isAuthenticated, abortInFlightReload]);

  useEffect(() => {
    return () => {
      requestVersionRef.current += 1;
      abortInFlightReload();
    };
  }, [abortInFlightReload]);

  const reload = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    abortInFlightReload();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const version = ++requestVersionRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const payload = await requestJson<{ data?: WorkoutTemplateDto[] }>(
        API_PREFIX,
        {
          cache: "no-store",
          signal: controller.signal,
        },
      );

      if (version !== requestVersionRef.current) {
        return;
      }

      setTemplates(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        version !== requestVersionRef.current
      ) {
        return;
      }

      setError(
        err instanceof Error ? err.message : "Failed to load templates",
      );
    } finally {
      if (version === requestVersionRef.current) {
        setIsLoading(false);
      }
    }
  }, [isAuthenticated, abortInFlightReload]);

  const runMutation = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      requestVersionRef.current += 1;
      abortInFlightReload();
      setIsSaving(true);
      setError(null);
      try {
        return await action();
      } finally {
        setIsSaving(false);
      }
    },
    [abortInFlightReload],
  );

  const createTemplate = useCallback(
    async (input: WorkoutTemplateInput): Promise<WorkoutTemplateDto> => {
      return runMutation(async () => {
        const payload = await requestJson<{ data: WorkoutTemplateDto }>(
          API_PREFIX,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          },
        );
        const created = payload.data;
        setTemplates((prev) => [created, ...prev]);
        return created;
      });
    },
    [runMutation],
  );

  const updateTemplate = useCallback(
    async (
      id: string,
      patch: WorkoutTemplatePatchInput,
    ): Promise<WorkoutTemplateDto> => {
      return runMutation(async () => {
        const payload = await requestJson<{ data: WorkoutTemplateDto }>(
          `${API_PREFIX}/${id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          },
        );
        const updated = payload.data;
        setTemplates((prev) => [
          updated,
          ...prev.filter((item) => item.id !== updated.id),
        ]);
        return updated;
      });
    },
    [runMutation],
  );

  const deleteTemplate = useCallback(
    async (id: string): Promise<void> => {
      await runMutation(async () => {
        await requestJson<{ data: { id: string } }>(`${API_PREFIX}/${id}`, {
          method: "DELETE",
        });
        setTemplates((prev) => prev.filter((item) => item.id !== id));
      });
    },
    [runMutation],
  );

  return {
    templates,
    isLoading,
    isSaving,
    error,
    isAuthenticated,
    isAuthLoading,
    reload,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  };
}
