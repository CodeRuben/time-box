"use client";

import { useState } from "react";
import { isSameDay } from "date-fns";
import { ChartColumn, Download } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { AutosaveIndicator } from "../components/autosave-indicator";
import { FeatureGate } from "../components/feature-gate";
import { AddWorkoutActions } from "./components/add-workout-actions";
import { ClearWorkoutsDialog } from "./components/clear-workouts-dialog";
import { ExportWorkoutsDialog } from "./components/export-workouts-dialog";
import { HistoricalInsightsSheet } from "./components/historical-insights-sheet";
import { SelectedDayCard } from "./components/selected-day-card";
import { WorkoutCalendar } from "./components/workout-calendar";
import { useWorkoutExport } from "./hooks/use-workout-export";
import { prefetchWorkoutInsights } from "./hooks/use-workout-insights";
import { useWorkoutTrackerPage } from "./hooks/use-workout-tracker-page";

function WorkoutTrackerPageContent() {
  const { data: session, status } = useSession();
  const insightsUserKey = session?.user?.id ?? session?.user?.email ?? null;
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const {
    calendarDays,
    calendarMonth,
    data,
    autosaveStatus,
    getDaySummaryForDate,
    isClearDialogOpen,
    isLoading,
    isInitialLoading,
    selectedDate,
    selectedDateLabel,
    selectedDateFullLabel,
    today,
    goToNextMonth,
    goToPreviousMonth,
    goToToday,
    handleChangeMonthIndex,
    handleChangeYear,
    handleAddSubtask,
    handleAddWorkout,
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
    setIsClearDialogOpen,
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 lg:mb-8">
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
              className="will-change-transform ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              onPointerEnter={() => prefetchWorkoutInsights(status, insightsUserKey)}
              onFocus={() => prefetchWorkoutInsights(status, insightsUserKey)}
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

        <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px]">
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
              isLoading={isLoading}
              isSelectedToday={isSameDay(selectedDate, today)}
              selectedDateLabel={selectedDateLabel}
              workouts={data.workouts}
              onOpenClearDialog={() => setIsClearDialogOpen(true)}
              onCycleWorkoutType={handleCycleWorkoutType}
              onDeleteWorkout={handleDeleteWorkout}
              onWorkoutNameChange={handleWorkoutNameChange}
              onToggleSubtask={handleToggleSubtask}
              onSubtaskNameChange={handleSubtaskNameChange}
              onDeleteSubtask={handleDeleteSubtask}
              onAddSubtask={handleAddSubtask}
              footer={
                <AddWorkoutActions
                  disabled={isLoading}
                  onAddBlankWorkout={handleAddWorkout}
                  onSelectTemplate={handleTemplateSelected}
                  onCopyPrevious={handleCopyPrevious}
                  previousWorkoutEntries={previousWorkoutEntries}
                  isPreviousWorkoutsLoading={isPreviousWorkoutsLoading}
                  onLoadPreviousWorkouts={loadPreviousWorkouts}
                />
              }
            />
          </div>
        </Card>
      </div>

      <ClearWorkoutsDialog
        isOpen={isClearDialogOpen}
        selectedDateLabel={selectedDateFullLabel}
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
