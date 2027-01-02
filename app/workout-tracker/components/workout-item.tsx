"use client";

import { memo } from "react";
import { Check, Plus, X } from "lucide-react";
import type { Workout, WorkoutSubtask } from "@/lib/use-workout-storage";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { getWorkoutTypeDisplay } from "../constants";

const SUBTASK_STATUS_STYLES: Record<
  WorkoutSubtask["status"],
  { segment: string; badge: string }
> = {
  completed: {
    segment: "bg-emerald-500",
    badge: "bg-emerald-500 text-white",
  },
  error: {
    segment: "bg-destructive",
    badge: "bg-destructive text-white",
  },
  pending: {
    segment: "bg-foreground/15",
    badge: "bg-foreground/15 hover:bg-foreground/30",
  },
};

interface WorkoutItemProps {
  workout: Workout;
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

export const WorkoutItem = memo(function WorkoutItem({
  workout,
  onCycleWorkoutType,
  onDeleteWorkout,
  onWorkoutNameChange,
  onToggleSubtask,
  onSubtaskNameChange,
  onDeleteSubtask,
  onAddSubtask,
}: WorkoutItemProps) {
  const typeDisplay = getWorkoutTypeDisplay(workout.type);

  return (
    <li className="rounded-xl border border-border bg-card p-3 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => onCycleWorkoutType(workout.id)}
            title={`Type: ${typeDisplay.label} (click to cycle)`}
            aria-label={`Cycle workout type (currently ${typeDisplay.label})`}
            className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,scale] duration-150 ease-out-quint hover:bg-muted active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "size-2.5 rounded-full",
                typeDisplay.dotClass ?? "bg-muted-foreground/50",
              )}
            />
          </button>
          <input
            value={workout.name}
            onChange={(event) =>
              onWorkoutNameChange(workout.id, event.target.value)
            }
            placeholder="Workout name..."
            aria-label="Workout name"
            className="min-w-0 flex-1 rounded-sm bg-transparent px-1 py-0.5 text-base font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onDeleteWorkout(workout.id)}
          aria-label={`Remove ${workout.name.trim() || "workout"}`}
          className="size-6 shrink-0 text-muted-foreground hover:text-destructive"
        >
          <X className="size-3.5" aria-hidden />
        </Button>
      </div>

      {workout.subtasks.length > 0 && (
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {workout.subtasks.map((subtask) => (
            <div
              key={subtask.id}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-150",
                SUBTASK_STATUS_STYLES[subtask.status].segment,
              )}
            />
          ))}
        </div>
      )}

      <div className="mt-2.5 space-y-1">
        {workout.subtasks.map((subtask) => (
          <div
            key={subtask.id}
            className="group/row flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5"
          >
            <button
              type="button"
              onClick={() => onToggleSubtask(workout.id, subtask.id)}
              aria-label={`Cycle status for ${subtask.name.trim() || "exercise"}`}
              className={cn(
                "flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,color,scale] duration-150 ease-out-quint active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                SUBTASK_STATUS_STYLES[subtask.status].badge,
              )}
            >
              {subtask.status === "completed" && (
                <Check className="size-2.5 stroke-[3]" aria-hidden />
              )}
              {subtask.status === "error" && (
                <X className="size-2.5 stroke-[3]" aria-hidden />
              )}
            </button>
            <input
              value={subtask.name}
              onChange={(event) =>
                onSubtaskNameChange(workout.id, subtask.id, event.target.value)
              }
              placeholder="Exercise..."
              aria-label="Exercise name"
              className={cn(
                "min-w-0 flex-1 rounded-sm bg-transparent px-1 py-0.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xs",
                subtask.status === "completed" &&
                  "text-muted-foreground line-through",
              )}
            />
            <button
              type="button"
              onClick={() => onDeleteSubtask(workout.id, subtask.id)}
              aria-label={`Delete ${subtask.name.trim() || "exercise"}`}
              className="cursor-pointer rounded p-1 text-muted-foreground opacity-100 transition-[opacity,color,scale] duration-150 ease-out-quint hover:text-destructive active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/row:opacity-100 sm:group-focus-within/row:opacity-100"
            >
              <X className="size-3" aria-hidden />
            </button>
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onAddSubtask(workout.id)}
          className="h-auto w-full gap-1 rounded-lg border border-dashed border-border py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-accent/40 hover:text-foreground"
        >
          <Plus className="size-3" aria-hidden />
          Add exercise
        </Button>
      </div>
    </li>
  );
});
