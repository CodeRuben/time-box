"use client";

import type { ReactNode } from "react";
import { Eraser } from "lucide-react";
import type { Workout } from "@/lib/use-workout-storage";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WORKOUT_CARD_HEADER_CLASS } from "../constants";
import { WorkoutItem } from "./workout-item";

interface SelectedDayCardProps {
  isLoading: boolean;
  isSelectedToday: boolean;
  selectedDateLabel: string;
  workouts: Workout[];
  footer: ReactNode;
  onOpenClearDialog: () => void;
  onCycleWorkoutType: (workoutId: string) => void;
  onDeleteWorkout: (workoutId: string) => void;
  onWorkoutNameChange: (workoutId: string, name: string) => void;
  onToggleSubtask: (workoutId: string, subtaskId: string) => void;
  onSubtaskNameChange: (
    workoutId: string,
    subtaskId: string,
    name: string,
  ) => void;
  onDeleteSubtask: (workoutId: string, subtaskId: string) => void;
  onAddSubtask: (workoutId: string) => void;
}

export function SelectedDayCard({
  isLoading,
  isSelectedToday,
  selectedDateLabel,
  workouts,
  footer,
  onOpenClearDialog,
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
    <aside className="border-t border-border bg-muted/15 xl:relative xl:border-t-0 xl:border-l">
      {/* On xl+, absolute inset-0 locks this pane's height to the calendar grid so long workout lists scroll instead of stretching the calendar */}
      <div className="flex flex-col xl:absolute xl:inset-0">
        <div
          className={cn(
            WORKOUT_CARD_HEADER_CLASS,
            "bg-card/60 px-4 py-3.5 sm:px-5",
          )}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold leading-none text-foreground">
                  {selectedDateLabel}
                </h2>
                {isSelectedToday && (
                  <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    Today
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {isLoading
                  ? "Loading workouts..."
                  : hasWorkouts
                    ? `${workouts.length} ${workouts.length === 1 ? "session" : "sessions"} logged`
                    : "Rest day"}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onOpenClearDialog}
              disabled={isLoading || !hasWorkouts}
              aria-label="Clear workouts for selected date"
              className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
            >
              <Eraser className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {isLoading ? (
            <div className="text-sm text-muted-foreground">
              Loading workouts...
            </div>
          ) : !hasWorkouts ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 px-4 py-8 text-center">
              <p className="text-sm font-medium text-foreground/80">
                Nothing scheduled
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add a workout below to start tracking this day.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {workouts.map((workout) => (
                <WorkoutItem
                  key={workout.id}
                  workout={workout}
                  onCycleWorkoutType={onCycleWorkoutType}
                  onDeleteWorkout={onDeleteWorkout}
                  onWorkoutNameChange={onWorkoutNameChange}
                  onToggleSubtask={onToggleSubtask}
                  onSubtaskNameChange={onSubtaskNameChange}
                  onDeleteSubtask={onDeleteSubtask}
                  onAddSubtask={onAddSubtask}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="shrink-0 border-t border-border bg-card/40 px-4 py-3 sm:px-5">
          {footer}
        </div>
      </div>
    </aside>
  );
}
