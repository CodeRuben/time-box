"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTransformedTextarea } from "@/hooks/use-transformed-textarea";
import { useTransientValue } from "@/hooks/use-transient-value";
import {
  closePinnedTab,
  countPinnedTabLines,
  createPinnedTab,
  extractPromotableNoteLines,
  hasPinnedTabContent,
  MAX_PINNED_NOTE_TABS,
  MAX_PINNED_TAB_LABEL_LENGTH,
  renamePinnedTab,
  selectPinnedTab,
  updatePinnedTabContent,
  type PinnedNotesData,
  type PinnedNoteTab,
} from "@/lib/pinned-notes";
import { cn } from "@/lib/utils";
import { ClosePinnedTabAlert } from "./close-pinned-tab-alert";

const PROMOTE_FEEDBACK_MS = 1100;

const TAP =
  "cursor-pointer transition-[color,background-color,border-color,opacity,transform] duration-150 ease-out-quint active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:active:scale-100";

/** Touch keeps the control visible; a pointer that can hover reveals it on the row. */
const HOVER_REVEAL =
  "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100";

function SendMark({ promoted }: { promoted: boolean }) {
  return (
    <span className="relative inline-flex size-3 shrink-0" aria-hidden>
      <ArrowUpRight
        className={cn(
          "absolute inset-0 size-3 text-muted-foreground transition-[opacity,transform] duration-150 ease-out-quint motion-reduce:transition-none",
          promoted ? "scale-90 opacity-0" : "scale-100 opacity-100"
        )}
      />
      <Check
        className={cn(
          "absolute inset-0 size-3 text-green-600 transition-[opacity,transform] duration-150 ease-out-quint motion-reduce:transition-none dark:text-green-400",
          promoted ? "scale-100 opacity-100" : "scale-90 opacity-0"
        )}
      />
    </span>
  );
}

interface PinnedNotesProps {
  data: PinnedNotesData;
  onChange: (
    updater: PinnedNotesData | ((prev: PinnedNotesData) => PinnedNotesData)
  ) => void;
  onSendToFocus: (label: string) => void;
}

export function PinnedNotes({
  data,
  onChange,
  onSendToFocus,
}: PinnedNotesProps) {
  const [addingTab, setAddingTab] = useState(false);
  const [newTabLabel, setNewTabLabel] = useState("");
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [pendingCloseTabId, setPendingCloseTabId] = useState<string | null>(
    null
  );
  const promotedFeedback = useTransientValue<string>(PROMOTE_FEEDBACK_MS);

  const activeTab: PinnedNoteTab = useMemo(
    () => data.tabs.find((t) => t.id === data.activeTabId) ?? data.tabs[0],
    [data.activeTabId, data.tabs]
  );

  const pendingCloseTab: PinnedNoteTab | null = useMemo(
    () =>
      pendingCloseTabId
        ? (data.tabs.find((t) => t.id === pendingCloseTabId) ?? null)
        : null,
    [data.tabs, pendingCloseTabId]
  );

  const { textareaRef, handleChange: handleContentChange } =
    useTransformedTextarea(activeTab.content, (nextContent) => {
      onChange((prev) =>
        updatePinnedTabContent(prev, activeTab.id, nextContent)
      );
    });

  const promotableLines = useMemo(
    () => extractPromotableNoteLines(activeTab.content),
    [activeTab.content]
  );

  const lineCount = useMemo(
    () => countPinnedTabLines(activeTab.content),
    [activeTab.content]
  );

  const handleSelectTab = (tabId: string) => {
    onChange((prev) => selectPinnedTab(prev, tabId));
  };

  const commitNewTab = () => {
    const trimmed = newTabLabel.trim();
    if (trimmed) {
      const id = crypto.randomUUID();
      onChange((prev) => createPinnedTab(prev, trimmed, id));
    }
    setNewTabLabel("");
    setAddingTab(false);
  };

  const handleCreateTab = (event: React.FormEvent) => {
    event.preventDefault();
    commitNewTab();
  };

  const handleStartRename = (tab: PinnedNoteTab) => {
    if (tab.locked) return;
    setEditingTabId(tab.id);
    setEditingLabel(tab.label);
  };

  const handleCommitRename = () => {
    if (!editingTabId) return;
    const targetId = editingTabId;
    const nextLabel = editingLabel;
    onChange((prev) => renamePinnedTab(prev, targetId, nextLabel));
    setEditingTabId(null);
    setEditingLabel("");
  };

  const handleCloseTab = (tab: PinnedNoteTab) => {
    if (hasPinnedTabContent(tab)) {
      setPendingCloseTabId(tab.id);
      return;
    }
    onChange((prev) => closePinnedTab(prev, tab.id));
  };

  const handleConfirmCloseTab = (tabId: string) => {
    onChange((prev) => closePinnedTab(prev, tabId));
    setPendingCloseTabId(null);
  };

  const handlePromoteLine = (line: string) => {
    onSendToFocus(line);
    promotedFeedback.trigger(line);
  };

  return (
    <section aria-label="Pinned Notes" className="space-y-3">
      <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
        Pinned Notes
      </h2>

      <div className="overflow-hidden rounded-xl border border-input bg-card shadow-xs">
        <div
          className="flex items-end gap-0.5 overflow-x-auto border-b border-border/70 bg-muted/35 px-2 pt-2 scrollbar-hide"
          role="tablist"
          aria-label="Pinned note tabs"
        >
          {data.tabs.map((tab) => {
            const isActive = tab.id === activeTab.id;
            const isEditing = editingTabId === tab.id;
            return (
              <div
                key={tab.id}
                className={cn(
                  "group relative flex shrink-0 items-center gap-1 rounded-t-lg border border-b-0 px-2.5 text-xs font-medium",
                  isActive
                    ? "z-10 -mb-px border-border/80 bg-card pt-1.5 pb-2 text-foreground"
                    : "border-transparent py-1.5 text-muted-foreground"
                )}
              >
                {isEditing ? (
                  <Input
                    value={editingLabel}
                    onChange={(e) => setEditingLabel(e.target.value)}
                    onBlur={handleCommitRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCommitRename();
                      } else if (e.key === "Escape") {
                        setEditingTabId(null);
                        setEditingLabel("");
                      }
                    }}
                    maxLength={MAX_PINNED_TAB_LABEL_LENGTH}
                    className="h-6 w-24 px-1.5 text-xs shadow-none"
                    aria-label="Rename tab"
                    autoFocus
                    autoComplete="off"
                  />
                ) : (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(tab.id)}
                    onDoubleClick={() => handleStartRename(tab)}
                    title={tab.locked ? undefined : "Double-click to rename"}
                    className={cn(TAP, "select-none rounded-sm px-0.5")}
                  >
                    {tab.label}
                  </button>
                )}

                {!tab.locked && !isEditing && (
                  <button
                    type="button"
                    onClick={() => handleCloseTab(tab)}
                    className={cn(
                      TAP,
                      HOVER_REVEAL,
                      "inline-flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground/70 hover:bg-muted hover:text-foreground"
                    )}
                    aria-label={`Close ${tab.label} tab`}
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                )}
              </div>
            );
          })}

          {addingTab ? (
            <form
              onSubmit={handleCreateTab}
              className="mb-1.5 ml-1 flex items-center gap-1"
            >
              <Input
                value={newTabLabel}
                onChange={(e) => setNewTabLabel(e.target.value)}
                onBlur={commitNewTab}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setNewTabLabel("");
                    setAddingTab(false);
                  }
                }}
                maxLength={MAX_PINNED_TAB_LABEL_LENGTH}
                placeholder="Tab name..."
                className="h-7 w-28 px-2 text-xs shadow-none"
                aria-label="New pinned note tab"
                autoFocus
                autoComplete="off"
              />
            </form>
          ) : (
            data.tabs.length < MAX_PINNED_NOTE_TABS && (
              <button
                type="button"
                onClick={() => setAddingTab(true)}
                className={cn(
                  TAP,
                  "mb-1.5 ml-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                title="New tab"
                aria-label="New pinned note tab"
              >
                <Plus className="size-3.5" aria-hidden />
              </button>
            )
          )}
        </div>

        <div className="space-y-3 bg-card p-3.5">
          <Textarea
            ref={textareaRef}
            value={activeTab.content}
            onChange={handleContentChange}
            placeholder={`Write persistent notes for "${activeTab.label}"...`}
            style={{ fieldSizing: "fixed" }}
            className="scrollbar-themed field-sizing-fixed min-h-[104px] max-h-[180px] resize-none border-0 bg-transparent p-0 text-sm leading-relaxed shadow-none focus-visible:ring-0 dark:bg-transparent"
          />

          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
            {promotableLines.length > 0 && (
              <>
                <span className="mr-0.5 text-[11px] font-medium text-muted-foreground">
                  Send to Focus:
                </span>
                {promotableLines.slice(0, 3).map((line) => {
                  const isPromoted = promotedFeedback.value === line;
                  return (
                    <button
                      key={line}
                      type="button"
                      onClick={() => handlePromoteLine(line)}
                      className={cn(
                        TAP,
                        "inline-flex max-w-[220px] items-center gap-1 rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 text-[11px] hover:border-border hover:bg-muted"
                      )}
                      title={`Add "${line}" to today's Focus List`}
                      aria-label={
                        isPromoted
                          ? `Added "${line}" to today's Focus List`
                          : `Add "${line}" to today's Focus List`
                      }
                    >
                      <span className="min-w-0 truncate">{line}</span>
                      <SendMark promoted={isPromoted} />
                    </button>
                  );
                })}
              </>
            )}
            <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
              {lineCount} {lineCount === 1 ? "line" : "lines"}
            </span>
          </div>
        </div>
      </div>

      <ClosePinnedTabAlert
        tab={pendingCloseTab}
        open={pendingCloseTab !== null}
        onOpenChange={(open) => {
          if (!open) setPendingCloseTabId(null);
        }}
        onConfirm={handleConfirmCloseTab}
      />
    </section>
  );
}
