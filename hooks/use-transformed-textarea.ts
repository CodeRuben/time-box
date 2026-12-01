"use client";

import { useLayoutEffect, useRef } from "react";
import { applyBrainDumpTransforms } from "@/lib/brain-dump-transforms";

/**
 * Wraps a controlled `<textarea>` with inline brain-dump transforms (`- ` -> `• `,
 * `-- ` -> `→ `) while preserving cursor position across controlled updates.
 */
export function useTransformedTextarea(
  value: string,
  onChange: (nextValue: string) => void
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingCursorRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const cursor = pendingCursorRef.current;
    const textarea = textareaRef.current;
    if (cursor === null || !textarea) return;
    textarea.setSelectionRange(cursor, cursor);
    pendingCursorRef.current = null;
  }, [value]);

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const cursor = event.target.selectionStart ?? event.target.value.length;
    const transformed = applyBrainDumpTransforms(event.target.value, cursor);
    if (
      transformed.cursor !== cursor ||
      transformed.text !== event.target.value
    ) {
      pendingCursorRef.current = transformed.cursor;
    }
    onChange(transformed.text);
  };

  return { textareaRef, handleChange };
}
