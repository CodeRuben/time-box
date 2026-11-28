"use client";

import { Activity, CircleHelp, Dumbbell, Flame } from "lucide-react";
import type { WorkoutType } from "@/lib/workout-day-data";
import { cn } from "@/lib/utils";
import { getWorkoutTypeDisplay } from "../constants";

interface WorkoutTypeIconProps {
  type: WorkoutType;
  className?: string;
}

export function WorkoutTypeIcon({
  type,
  className = "size-4",
}: WorkoutTypeIconProps) {
  if (type === "resistance") {
    return <Dumbbell className={className} aria-hidden />;
  }
  if (type === "cardio") {
    return <Activity className={className} aria-hidden />;
  }
  if (type === "hybrid") {
    return <Flame className={className} aria-hidden />;
  }
  return <CircleHelp className={className} aria-hidden />;
}

interface WorkoutTypeBadgeProps {
  type: WorkoutType;
  size?: "sm" | "md";
}

export function WorkoutTypeBadge({
  type,
  size = "md",
}: WorkoutTypeBadgeProps) {
  const { label, iconClass } = getWorkoutTypeDisplay(type);

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "sm" ? "size-6 rounded-md" : "size-8 rounded-lg",
        iconClass,
      )}
    >
      <WorkoutTypeIcon
        type={type}
        className={size === "sm" ? "size-3.5 shrink-0" : "size-4 shrink-0"}
      />
    </span>
  );
}
