import type { WorkoutDotType, WorkoutType } from "@/lib/workout-day-data";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MAX_CALENDAR_DOTS = 4;

export const PRIMARY_DIALOG_ACTION_CLASS =
  "active:scale-[0.97] ease-out will-change-transform motion-reduce:transition-none motion-reduce:active:scale-100";

export const WORKOUT_CARD_HEADER_CLASS =
  "flex min-h-[60px] shrink-0 items-center border-b border-border xl:h-[72px] xl:py-0";

export const WORKOUT_TYPE_META: Record<
  WorkoutDotType,
  {
    label: string;
    dotClass: string;
    badgeClass: string;
    chipClass: string;
    calendarIconClass: string;
  }
> = {
  resistance: {
    label: "Resistance training",
    dotClass: "bg-blue-500",
    badgeClass: "bg-blue-500/20 text-blue-700 dark:text-blue-300",
    chipClass:
      "bg-blue-500/14 text-blue-700 dark:bg-blue-400/18 dark:text-blue-200",
    calendarIconClass:
      "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200",
  },
  cardio: {
    label: "Cardio",
    dotClass: "bg-teal-500",
    badgeClass: "bg-teal-500/20 text-teal-700 dark:text-teal-300",
    chipClass:
      "bg-teal-500/14 text-teal-700 dark:bg-teal-400/18 dark:text-teal-200",
    calendarIconClass:
      "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  },
  hybrid: {
    label: "Hybrid",
    dotClass: "bg-orange-500",
    badgeClass: "bg-orange-500/20 text-orange-700 dark:text-orange-300",
    chipClass:
      "bg-orange-500/14 text-orange-700 dark:bg-orange-400/18 dark:text-orange-200",
    calendarIconClass:
      "bg-orange-200 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
  },
};

export function getWorkoutTypeDisplay(type: WorkoutType): {
  label: string;
  iconClass: string;
  chipClass: string;
  dotClass: string | null;
} {
  if (type === "unknown") {
    return {
      label: "Unspecified",
      iconClass: "bg-muted text-muted-foreground",
      chipClass: "bg-muted text-muted-foreground",
      dotClass: null,
    };
  }

  const meta = WORKOUT_TYPE_META[type];
  return {
    label: meta.label,
    iconClass: meta.calendarIconClass,
    chipClass: meta.chipClass,
    dotClass: meta.dotClass,
  };
}
