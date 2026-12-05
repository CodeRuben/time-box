"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createCustomFocusItemSource } from "@/lib/focus-item-source";
import type { FocusItemSource } from "@/lib/focus-item-source";

interface FocusBoardAddFieldProps {
  draft: string;
  onDraftChange: (draft: string) => void;
  onAdd: (source: FocusItemSource) => void;
}

export function FocusBoardAddField({
  draft,
  onDraftChange,
  onAdd,
}: FocusBoardAddFieldProps) {
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const label = draft.trim();
    if (!label) {
      return;
    }
    onAdd(createCustomFocusItemSource(label));
    onDraftChange("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === "Escape") {
      onDraftChange("");
      event.currentTarget.blur();
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex w-full items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-3 py-2 transition-colors duration-150 ease-out focus-within:border-ring/60 focus-within:bg-card motion-reduce:transition-none"
    >
      <Plus className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add a focus item..."
        aria-label="Add a focus item"
        className="h-7 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      {draft.trim() ? (
        <Button type="submit" size="sm" className="h-7 px-2.5 text-xs">
          Add
        </Button>
      ) : null}
    </form>
  );
}
