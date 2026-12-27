"use client";

import { Eraser } from "lucide-react";
import { type Workout } from "@/lib/use-workout-storage";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";
import type { PreviousWorkoutEntry } from "../hooks/use-previous-workouts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddWorkoutPopover } from "./add-workout-popover";
import { WorkoutItem } from "./workout-item";

interface SelectedDayCardProps {
  isAddWorkoutPopoverOpen: boolean;
  isLoading: boolean;
  isSelectedToday: boolean;
  selectedDateLabel: string;
  workouts: Workout[];
  onOpenClearDialog: () => void;
  onAddWorkoutPopoverOpenChange: (open: boolean) => void;
  onAddBlankWorkout: () => void;
  onSelectTemplate: (template: WorkoutTemplateDto) => void;
  onCopyPrevious: (workout: Workout) => void;
  previousWorkoutEntries: PreviousWorkoutEntry[];
  isPreviousWorkoutsLoading: boolean;
  onLoadPreviousWorkouts: () => void;
  isWorkoutExpanded: (workoutId: string) => boolean;
  onToggleWorkoutExpanded: (workoutId: string) => void;
  onCycleWorkoutType: (workout: Workout) => void;
  onDeleteWorkout: (workout: Workout) => void;
  onWorkoutNameChange: (workout: Workout, name: string) => void;
  onToggleSubtask: (workout: Workout, subtaskId: string) => void;
  onSubtaskNameChange: (
    workout: Workout,
    subtaskId: string,
    name: string,
  ) => void;
  onDeleteSubtask: (workout: Workout, subtaskId: string) => void;
  onAddSubtask: (workout: Workout) => void;
}

export function SelectedDayCard({
  isAddWorkoutPopoverOpen,
  isLoading,
  isSelectedToday,
  selectedDateLabel,
  workouts,
  onOpenClearDialog,
  onAddWorkoutPopoverOpenChange,
  onAddBlankWorkout,
  onSelectTemplate,
  onCopyPrevious,
  previousWorkoutEntries,
  isPreviousWorkoutsLoading,
  onLoadPreviousWorkouts,
  isWorkoutExpanded,
  onToggleWorkoutExpanded,
  onCycleWorkoutType,
  onDeleteWorkout,
  onWorkoutNameChange,
  onToggleSubtask,
  onSubtaskNameChange,
  onDeleteSubtask,
  onAddSubtask,
}: SelectedDayCardProps) {
  const hasWorkouts = workouts.length > 0;

  return (
    <Card className="h-fit gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
      <CardHeader className="border-b border-border px-4 py-4 !pb-4 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CardTitle className="truncate text-base font-semibold sm:text-lg">
                {selectedDateLabel}
              </CardTitle>
              {isSelectedToday && (
                <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Today
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isLoading
                ? "Loading workouts..."
                : hasWorkouts
                  ? `${workouts.length} ${workouts.length === 1 ? "session" : "sessions"} logged`
                  : "Rest day — no workouts logged"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenClearDialog}
            disabled={isLoading || !hasWorkouts}
            aria-label="Clear workouts for selected date"
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Eraser className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-5">
        {isLoading ? (
          <div className="text-sm text-muted-foreground">
            Loading workouts...
          </div>
        ) : (
          <>
            {!hasWorkouts && (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <p className="text-sm font-medium text-foreground/80">
                  Nothing scheduled
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add a workout below to start tracking this day.
                </p>
              </div>
            )}

            {hasWorkouts && (
              <ul className="space-y-2.5">
                {workouts.map((workout) => (
                  <WorkoutItem
                    key={workout.id}
                    workout={workout}
                    isExpanded={isWorkoutExpanded(workout.id)}
                    onToggleExpanded={() =>
                      onToggleWorkoutExpanded(workout.id)
                    }
                    onCycleWorkoutType={() => onCycleWorkoutType(workout)}
                    onDeleteWorkout={() => onDeleteWorkout(workout)}
                    onWorkoutNameChange={(name) =>
                      onWorkoutNameChange(workout, name)
                    }
                    onToggleSubtask={(subtaskId) =>
                      onToggleSubtask(workout, subtaskId)
                    }
                    onSubtaskNameChange={(subtaskId, name) =>
                      onSubtaskNameChange(workout, subtaskId, name)
                    }
                    onDeleteSubtask={(subtaskId) =>
                      onDeleteSubtask(workout, subtaskId)
                    }
                    onAddSubtask={() => onAddSubtask(workout)}
                  />
                ))}
              </ul>
            )}

            <AddWorkoutPopover
              isOpen={isAddWorkoutPopoverOpen}
              onOpenChange={onAddWorkoutPopoverOpenChange}
              onAddBlankWorkout={onAddBlankWorkout}
              onSelectTemplate={onSelectTemplate}
              onCopyPrevious={onCopyPrevious}
              previousWorkoutEntries={previousWorkoutEntries}
              isPreviousWorkoutsLoading={isPreviousWorkoutsLoading}
              onLoadPreviousWorkouts={onLoadPreviousWorkouts}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
