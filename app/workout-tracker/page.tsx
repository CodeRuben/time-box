"use client";

import { useState } from "react";
import { isSameDay } from "date-fns";
import { ChartColumn, Download } from "lucide-react";
import { ClearWorkoutsDialog } from "./components/clear-workouts-dialog";
import { ExportWorkoutsDialog } from "./components/export-workouts-dialog";
import { HistoricalInsightsSheet } from "./components/historical-insights-sheet";
import { SelectedDayCard } from "./components/selected-day-card";
import { WorkoutCalendar } from "./components/workout-calendar";
import { useWorkoutExport } from "./hooks/use-workout-export";
import { useWorkoutTrackerPage } from "./hooks/use-workout-tracker-page";
import { AutosaveIndicator } from "../components/autosave-indicator";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { FeatureGate } from "../components/feature-gate";

function WorkoutTrackerPageContent() {
  const { status } = useSession();
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const {
    calendarDays,
    calendarMonth,
    data,
    autosaveStatus,
    getDaySummaryForDate,
    isAddWorkoutPopoverOpen,
    isClearDialogOpen,
    isLoading,
    isInitialLoading,
    selectedDate,
    selectedDateLabel,
    today,
    goToNextMonth,
    goToPreviousMonth,
    goToToday,
    handleChangeMonthIndex,
    handleChangeYear,
    handleAddSubtask,
    handleAddWorkout,
    handleAddWorkoutPopoverOpenChange,
    handleClearSelectedDate,
    handleCopyPrevious,
    handleCycleWorkoutType,
    handleDeleteWorkout,
    handleDeleteSubtask,
    handleSelectDate,
    handleSubtaskNameChange,
    handleTemplateSelected,
    handleToggleSubtask,
    handleWorkoutNameChange,
    isPreviousWorkoutsLoading,
    loadPreviousWorkouts,
    previousWorkoutEntries,
    isWorkoutExpanded,
    setIsAddWorkoutPopoverOpen,
    setIsClearDialogOpen,
    toggleWorkoutExpanded,
  } = useWorkoutTrackerPage();
  const {
    isDialogOpen: isExportDialogOpen,
    setIsDialogOpen: setIsExportDialogOpen,
    isExporting,
    exportWorkouts,
    isReady: isExportReady,
  } = useWorkoutExport();

  if (isInitialLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 lg:mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold leading-tight text-foreground">
              Workout Tracker
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track workouts by day and review past activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="active:scale-[0.97] ease-out will-change-transform motion-reduce:transition-none motion-reduce:active:scale-100"
              onClick={() => setIsInsightsOpen(true)}
              aria-label="Workout Insights"
              title="Workout Insights"
            >
              <ChartColumn className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsExportDialogOpen(true)}
              disabled={!isExportReady}
            >
              <Download className="h-4 w-4" aria-hidden />
              Export
            </Button>
            {status === "authenticated" && (
              <AutosaveIndicator status={autosaveStatus} />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
          <WorkoutCalendar
            calendarDays={calendarDays}
            calendarMonth={calendarMonth}
            selectedDate={selectedDate}
            today={today}
            onSelectDate={handleSelectDate}
            onPreviousMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            onGoToToday={goToToday}
            onChangeMonth={handleChangeMonthIndex}
            onChangeYear={handleChangeYear}
            getDaySummaryForDate={getDaySummaryForDate}
          />

          <SelectedDayCard
            isAddWorkoutPopoverOpen={isAddWorkoutPopoverOpen}
            isLoading={isLoading}
            isSelectedToday={isSameDay(selectedDate, today)}
            selectedDateLabel={selectedDateLabel}
            workouts={data.workouts}
            onOpenClearDialog={() => setIsClearDialogOpen(true)}
            onAddWorkoutPopoverOpenChange={handleAddWorkoutPopoverOpenChange}
            onAddBlankWorkout={() => {
              handleAddWorkout();
              setIsAddWorkoutPopoverOpen(false);
            }}
            onSelectTemplate={handleTemplateSelected}
            onCopyPrevious={handleCopyPrevious}
            previousWorkoutEntries={previousWorkoutEntries}
            isPreviousWorkoutsLoading={isPreviousWorkoutsLoading}
            onLoadPreviousWorkouts={loadPreviousWorkouts}
            isWorkoutExpanded={isWorkoutExpanded}
            onToggleWorkoutExpanded={toggleWorkoutExpanded}
            onCycleWorkoutType={handleCycleWorkoutType}
            onDeleteWorkout={(workout) => handleDeleteWorkout(workout.id)}
            onWorkoutNameChange={handleWorkoutNameChange}
            onToggleSubtask={handleToggleSubtask}
            onSubtaskNameChange={handleSubtaskNameChange}
            onDeleteSubtask={handleDeleteSubtask}
            onAddSubtask={handleAddSubtask}
          />
        </div>
      </div>

      <ClearWorkoutsDialog
        isOpen={isClearDialogOpen}
        selectedDateLabel={selectedDateLabel}
        onOpenChange={setIsClearDialogOpen}
        onConfirmClear={handleClearSelectedDate}
      />

      <ExportWorkoutsDialog
        isOpen={isExportDialogOpen}
        isExporting={isExporting}
        onOpenChange={setIsExportDialogOpen}
        onConfirmExport={() => {
          void exportWorkouts();
        }}
      />

      <HistoricalInsightsSheet
        open={isInsightsOpen}
        onOpenChange={setIsInsightsOpen}
      />
    </div>
  );
}

export default function WorkoutTrackerPage() {
  return (
    <FeatureGate featureKey="workouts">
      <WorkoutTrackerPageContent />
    </FeatureGate>
  );
}
