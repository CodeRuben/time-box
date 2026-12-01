"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Holds a temporary value that resets to `null` after `durationMs`, cancelling
 * any pending timer on re-trigger or unmount.
 */
export function useTransientValue<T>(durationMs: number) {
  const [value, setValue] = useState<T | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trigger = useCallback(
    (nextValue: T) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setValue(nextValue);
      timeoutRef.current = setTimeout(() => {
        setValue(null);
        timeoutRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { value, trigger };
}
