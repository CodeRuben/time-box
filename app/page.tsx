"use client";

import { useState, useRef, useCallback, useMemo, type SetStateAction } from "react";
import { addDays } from "date-fns";
import { PlannerHeader } from "./planner/components/planner-header";
import { PinnedNotes } from "./planner/components/pinned-notes";
import { WorkingNotes } from "./planner/components/working-notes";
import { DateSelector } from "./planner/components/date-selector";
import { FocusBoard } from "./planner/components/focus-board";
import { RecurringTasksButton } from "./planner/components/recurring-tasks-button";
import { RecurringTasksDialog } from "./planner/components/recurring-tasks-dialog";
import { ProductNotesButton } from "./planner/components/product-notes-button";
import { ProductNotesDialog } from "./planner/components/product-notes-dialog";
import { ClearDayAlert } from "./planner/components/clear-day-alert";
import { CopyPreviousDayDialog } from "./planner/components/copy-previous-day-dialog";
import { isAdminRole } from "@/lib/feature-access-rules";
import {
  copyPlannerDataFromPreviousDay,
  getDefaultData,
  hasCopyablePlannerData,
  usePlannerStorage,
  type CopyPreviousDayOptions,
} from "@/lib/use-planner-storage";
import { usePinnedNotesStorage } from "@/lib/use-pinned-notes-storage";
import { Button } from "@/components/ui/button";
import { Copy, Eraser, SlidersHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AutosaveIndicator } from "./components/autosave-indicator";
import type { AutosaveStatus } from "@/lib/autosave-status";
import { useSession } from "next-auth/react";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { FeatureGate } from "./components/feature-gate";
import { useRightColumnLayout } from "@/hooks/use-right-column-layout";
import { parseBrainDumpPriorityCandidates } from "@/lib/parse-brain-dump-priorities";
import type { FocusListItem } from "@/lib/focus-list";
import {
  appendFocusListSources,
  filterSourcesNotInFocusList,
} from "@/lib/focus-list";
import {
  createCustomFocusItemSource,
  getFocusItemSourceKey,
  type FocusItemSource,
} from "@/lib/focus-item-source";

function getPreviousDate(date: Date): Date {
  return addDays(date, -1);
}

function combineAutosaveStatus(
  a: AutosaveStatus,
  b: AutosaveStatus
): AutosaveStatus {
  if (a === "error" || b === "error") return "error";
  if (a === "saving" || b === "saving") return "saving";
  if (a === "saved" || b === "saved") return "saved";
  return "idle";
}

function PlannerPageContent() {
  const { data: session, status } = useSession();
  const isAdmin = isAdminRole(session?.user?.role);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const {
    data,
    setData,
    isLoading: isPlannerLoading,
    autosaveStatus: plannerAutosaveStatus,
    loadDataForDate,
    applyRecurringToCurrentDay,
  } = usePlannerStorage(date);
  const {
    data: pinnedNotes,
    setData: setPinnedNotes,
    isLoading: isPinnedNotesLoading,
    autosaveStatus: pinnedNotesAutosaveStatus,
  } = usePinnedNotesStorage();
  const isLoading = isPlannerLoading || isPinnedNotesLoading;
  const autosaveStatus = combineAutosaveStatus(
    plannerAutosaveStatus,
    pinnedNotesAutosaveStatus
  );
  const { rightColumnHeight } = useRightColumnLayout(
    leftColumnRef,
    !isLoading
  );

  // Dialog state
  const [recurringTasksOpen, setRecurringTasksOpen] = useState(false);
  const [productNotesOpen, setProductNotesOpen] = useState(false);
  const [clearDayAlertOpen, setClearDayAlertOpen] = useState(false);
  const [copyPreviousDialogOpen, setCopyPreviousDialogOpen] = useState(false);
  const [copyPreviousLoading, setCopyPreviousLoading] = useState(false);
  const [copyPreviousError, setCopyPreviousError] = useState<string | null>(null);

  const handleWorkingNotesChange = (value: string) => {
    setData((prev) => ({ ...prev, brainDump: value }));
  };

  const handleFocusItemsChange = useCallback(
    (updater: SetStateAction<FocusListItem[]>) => {
      setData((prev) => ({
        ...prev,
        focusList:
          typeof updater === "function" ? updater(prev.focusList) : updater,
      }));
    },
    [setData]
  );

  const handleSendPinnedNoteToFocus = useCallback(
    (label: string) => {
      if (!label.trim()) return;
      const source = createCustomFocusItemSource(label);
      handleFocusItemsChange((current) =>
        appendFocusListSources(current, [source])
      );
    },
    [handleFocusItemsChange]
  );

  const handleClearDay = () => {
    setData(getDefaultData());
  };

  const handleCopyPreviousDay = async (
    options: CopyPreviousDayOptions,
    sourceDate: Date
  ) => {
    if (!date) {
      setCopyPreviousError("Select a date before copying planner items.");
      return;
    }

    setCopyPreviousLoading(true);
    setCopyPreviousError(null);

    try {
      const previousData = await loadDataForDate(sourceDate);

      if (!previousData) {
        setCopyPreviousError("No planner data was found for that day.");
        return;
      }

      if (!hasCopyablePlannerData(previousData, options)) {
        setCopyPreviousError(
          "That day does not have any matching items to copy."
        );
        return;
      }

      setData((current) =>
        copyPlannerDataFromPreviousDay(current, previousData, options)
      );
      setCopyPreviousDialogOpen(false);
    } catch (error) {
      console.error("Failed to copy planner data from previous day:", error);
      setCopyPreviousError("Could not load the previous day's planner data.");
    } finally {
      setCopyPreviousLoading(false);
    }
  };

  const existingFocusSourceKeys = useMemo(
    () =>
      new Set(
        data.focusList.map((item) => getFocusItemSourceKey(item.source))
      ),
    [data.focusList]
  );

  const brainDumpCandidates = useMemo(
    () => parseBrainDumpPriorityCandidates(data.brainDump),
    [data.brainDump]
  );

  const brainDumpSources = useMemo<FocusItemSource[]>(
    () =>
      brainDumpCandidates.map((candidate) => ({
        type: "brain_dump",
        text: candidate.name,
      })),
    [brainDumpCandidates]
  );

  const canSyncWorkingNotesToFocus =
    filterSourcesNotInFocusList(brainDumpSources, existingFocusSourceKeys)
      .length > 0;

  const handleSyncWorkingNotesToFocus = useCallback(() => {
    handleFocusItemsChange((current) =>
      appendFocusListSources(current, brainDumpSources)
    );
  }, [brainDumpSources, handleFocusItemsChange]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8">
          {/* First Column */}
          <div ref={leftColumnRef} className="flex flex-col gap-6 lg:gap-8">
            <PlannerHeader />
            <PinnedNotes
              data={pinnedNotes}
              onChange={setPinnedNotes}
              onSendToFocus={handleSendPinnedNoteToFocus}
            />
            <WorkingNotes
              value={data.brainDump}
              onChange={handleWorkingNotesChange}
              canSyncToFocus={canSyncWorkingNotesToFocus}
              onSyncToFocus={handleSyncWorkingNotesToFocus}
            />
          </div>

          {/* Second Column */}
          <div
            className="flex min-h-0 flex-col gap-6 pt-2 lg:gap-8"
            style={{
              height:
                rightColumnHeight !== undefined
                  ? `${rightColumnHeight}px`
                  : undefined,
            }}
          >
            <div className="shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <DateSelector value={date} onChange={setDate} />
                {status === "authenticated" && (
                  <RecurringTasksButton
                    onClick={() => setRecurringTasksOpen(true)}
                  />
                )}
                {isAdmin && (
                  <ProductNotesButton
                    onClick={() => setProductNotesOpen(true)}
                  />
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      aria-label="Planner actions"
                    >
                      <SlidersHorizontal className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      disabled={!date}
                      onClick={() => {
                        setCopyPreviousError(null);
                        setCopyPreviousDialogOpen(true);
                      }}
                    >
                      <Copy className="h-4 w-4" />
                      Copy from day
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setClearDayAlertOpen(true)}
                    >
                      <Eraser className="h-4 w-4" />
                      Clear day
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {status === "authenticated" && (
                  <AutosaveIndicator status={autosaveStatus} />
                )}
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2.5">
              <h2 className="shrink-0 text-xl font-semibold text-foreground sm:text-2xl">
                Focus List
              </h2>
              <div className="min-h-0 flex-1">
                <FocusBoard
                  items={data.focusList}
                  onItemsChange={handleFocusItemsChange}
                  brainDumpCandidates={brainDumpCandidates}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recurring task dialogs */}
      {status === "authenticated" && (
        <RecurringTasksDialog
          open={recurringTasksOpen}
          onOpenChange={setRecurringTasksOpen}
          onTasksChanged={applyRecurringToCurrentDay}
        />
      )}

      {isAdmin && (
        <ProductNotesDialog
          open={productNotesOpen}
          onOpenChange={setProductNotesOpen}
        />
      )}

      <ClearDayAlert
        open={clearDayAlertOpen}
        onOpenChange={setClearDayAlertOpen}
        onConfirm={handleClearDay}
      />

      {copyPreviousDialogOpen && (
        <CopyPreviousDayDialog
          open={copyPreviousDialogOpen}
          onOpenChange={setCopyPreviousDialogOpen}
          onCopy={handleCopyPreviousDay}
          initialSourceDate={date ? getPreviousDate(date) : undefined}
          isCopying={copyPreviousLoading}
          error={copyPreviousError}
        />
      )}
    </div>
  );
}

export default function Home() {
  return (
    <FeatureGate featureKey="planner">
      <PlannerPageContent />
    </FeatureGate>
  );
}
