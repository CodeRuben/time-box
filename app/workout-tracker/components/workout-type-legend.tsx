import type { WorkoutDotType } from "@/lib/workout-day-data";
import { cn } from "@/lib/utils";
import { WORKOUT_TYPE_META } from "../constants";

const LEGEND_TYPES: WorkoutDotType[] = ["resistance", "cardio", "hybrid"];

interface WorkoutTypeLegendProps {
  className?: string;
}

export function WorkoutTypeLegend({ className }: WorkoutTypeLegendProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 text-xs text-muted-foreground",
        className,
      )}
    >
      {LEGEND_TYPES.map((type) => (
        <span key={type} className="flex items-center gap-1.5">
          <span
            className={cn(
              "h-2.5 w-0.5 rounded-full",
              WORKOUT_TYPE_META[type].dotClass,
            )}
          />
          {WORKOUT_TYPE_META[type].label}
        </span>
      ))}
    </div>
  );
}
