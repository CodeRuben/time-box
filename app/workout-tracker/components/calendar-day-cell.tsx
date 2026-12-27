"use client";

import { format } from "date-fns";
import {
  formatWorkoutDateKey,
  type CalendarDaySummary,
} from "@/lib/use-workout-storage";
import { getWorkoutDotTypesFromSummary } from "@/lib/workout-day-data";
import { cn } from "@/lib/utils";
import {
  getWorkoutTypeDisplay,
  MAX_CALENDAR_DOTS,
  WORKOUT_TYPE_META,
} from "../constants";

const MAX_VISIBLE_WORKOUTS = 3;

interface CalendarDayCellProps {
  day: Date;
  summary: CalendarDaySummary;
  outsideMonth: boolean;
  isSelected: boolean;
  isToday: boolean;
  onSelectDate: (day: Date) => void;
}

function getCalendarDayTileClass({
  outsideMonth,
  hasWorkouts,
  isToday,
  isSelected,
}: {
  outsideMonth: boolean;
  hasWorkouts: boolean;
  isToday: boolean;
  isSelected: boolean;
}): string {
  if (isSelected) {
    return cn(
      "border-dashed border-primary/80 bg-primary/10 text-foreground ring-1 ring-primary/20",
      isToday && "workout-today-glow",
    );
  }

  if (isToday) {
    return "workout-today-glow border-primary/45 bg-card text-foreground shadow-sm hover:border-primary/70";
  }

  if (outsideMonth) {
    return "border-border/40 bg-muted/20 text-muted-foreground/55 hover:bg-muted/35";
  }

  if (hasWorkouts) {
    return "border-border bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-foreground/25 hover:bg-accent/25";
  }

  return "border-border/70 bg-muted/30 text-foreground/85 hover:border-border hover:bg-accent/35";
}

export function CalendarDayCell({
  day,
  summary,
  outsideMonth,
  isSelected,
  isToday,
  onSelectDate,
}: CalendarDayCellProps) {
  const dateKey = formatWorkoutDateKey(day);
  const dayWorkouts = summary.workouts;
  const visibleWorkouts = dayWorkouts.slice(0, MAX_VISIBLE_WORKOUTS);
  const overflowCount = Math.max(0, dayWorkouts.length - MAX_VISIBLE_WORKOUTS);
  const workoutTypes = getWorkoutDotTypesFromSummary(summary);
  const visibleWorkoutTypes = workoutTypes.slice(0, MAX_CALENDAR_DOTS);
  const hiddenWorkoutCount = Math.max(
    0,
    workoutTypes.length - MAX_CALENDAR_DOTS,
  );

  return (
    <button
      type="button"
      onClick={() => onSelectDate(day)}
      aria-label={`Select ${format(day, "MMMM d, yyyy")}`}
      aria-pressed={isSelected}
      className={cn(
        "group relative flex min-h-12 cursor-pointer flex-col justify-between rounded-lg border p-1.5 text-left sm:min-h-[104px] sm:rounded-xl sm:p-2.5",
        "transition-[background-color,border-color,transform,box-shadow] duration-150 ease-out active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100",
        getCalendarDayTileClass({
          outsideMonth,
          hasWorkouts: dayWorkouts.length > 0,
          isToday,
          isSelected,
        }),
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <span
          className={cn(
            "text-xs font-semibold tabular-nums sm:text-sm",
            isToday && "font-bold text-primary",
            outsideMonth && !isSelected && "font-medium",
          )}
        >
          {format(day, "d")}
        </span>

        {summary.hasError && (
          <span
            title="Has skipped or missed exercise"
            className="mt-1 size-1.5 rounded-full bg-destructive/80"
          />
        )}
      </div>

      {visibleWorkoutTypes.length > 0 && (
        <div className="absolute right-1.5 bottom-1.5 flex items-center gap-0.5 sm:hidden">
          {visibleWorkoutTypes.map((type, index) => (
            <span
              key={`${dateKey}-${type}-${index}`}
              className={cn(
                "h-2 w-2 rounded-full",
                WORKOUT_TYPE_META[type].dotClass,
              )}
              title={WORKOUT_TYPE_META[type].label}
            />
          ))}
          {hiddenWorkoutCount > 0 && (
            <span className="text-[10px] font-medium text-muted-foreground">
              +{hiddenWorkoutCount}
            </span>
          )}
        </div>
      )}

      {dayWorkouts.length > 0 ? (
        <div className="mt-1.5 hidden space-y-0.5 sm:block">
          {visibleWorkouts.map((workout) => {
            const barClass =
              getWorkoutTypeDisplay(workout.type).dotClass ??
              "bg-muted-foreground/50";

            return (
              <div
                key={workout.id}
                className="flex items-center gap-1.5 text-[10px] leading-tight sm:text-[11px]"
              >
                <span
                  className={cn(
                    "h-2.5 w-[2.5px] shrink-0 rounded-full",
                    barClass,
                  )}
                />
                <span className="truncate text-foreground/85">
                  {workout.name}
                </span>
              </div>
            );
          })}
          {overflowCount > 0 && (
            <div className="pl-2.5 text-[10px] font-medium text-muted-foreground">
              +{overflowCount} more
            </div>
          )}
        </div>
      ) : (
        <span className="hidden text-[10px] text-muted-foreground/0 transition-colors duration-150 group-hover:text-muted-foreground/55 sm:inline">
          Rest
        </span>
      )}
    </button>
  );
}
