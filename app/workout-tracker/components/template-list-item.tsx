"use client";

import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { WORKOUT_TYPES, type WorkoutType } from "@/lib/workout-day-data";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getWorkoutTypeDisplay } from "../constants";
import { WorkoutTypeBadge } from "./workout-type-icon";

export interface WorkoutTemplateGroup {
  type: WorkoutType;
  label: string;
  dotClass: string | null;
  items: WorkoutTemplateDto[];
}

export function groupTemplatesByDiscipline(
  templates: WorkoutTemplateDto[],
): WorkoutTemplateGroup[] {
  const byType = new Map<WorkoutType, WorkoutTemplateDto[]>();
  for (const item of templates) {
    const list = byType.get(item.type) ?? [];
    list.push(item);
    byType.set(item.type, list);
  }

  return WORKOUT_TYPES.map((type) => {
    const display = getWorkoutTypeDisplay(type);
    return {
      type,
      label: display.label,
      dotClass: display.dotClass,
      items: byType.get(type) ?? [],
    };
  }).filter((group) => group.items.length > 0);
}

export function formatExercisePreview(exercises: string[]): string {
  if (exercises.length === 0) {
    return "No exercises";
  }

  const summary = exercises
    .slice(0, 3)
    .map((exercise) => exercise.replace(/\s*\([^)]*\)$/, ""))
    .join(" · ");

  return exercises.length > 3 ? `${summary}...` : summary;
}

interface TemplateListItemProps {
  template: WorkoutTemplateDto;
  isSelected: boolean;
  isInspecting: boolean;
  onToggleSelect: (id: string) => void;
  onToggleInspect: (id: string) => void;
  onEdit: (template: WorkoutTemplateDto) => void;
  onRequestDelete: (template: WorkoutTemplateDto) => void;
}

export function TemplateListItem({
  template,
  isSelected,
  isInspecting,
  onToggleSelect,
  onToggleInspect,
  onEdit,
  onRequestDelete,
}: TemplateListItemProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-card transition-colors duration-150",
        isSelected
          ? "border-border"
          : "border-border/70 hover:border-border hover:bg-muted/30",
      )}
    >
      <span
        data-selected={isSelected ? "true" : undefined}
        className="pointer-events-none absolute inset-y-2.5 left-0 w-1 origin-left rounded-r-full bg-primary opacity-0 scale-x-50 transition-[opacity,scale] duration-[180ms] ease-out-quint data-[selected=true]:opacity-100 data-[selected=true]:scale-x-100 motion-reduce:transition-none"
        aria-hidden
      />

      <div className="flex items-center justify-between gap-2 p-2 pl-2">
        <button
          type="button"
          aria-pressed={isSelected}
          onClick={() => onToggleSelect(template.id)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-1 text-left outline-none transition-[scale] duration-150 ease-out-quint active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          <WorkoutTypeBadge type={template.type} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-foreground">
                {template.name}
              </span>
              <Badge
                variant="secondary"
                className="h-4 shrink-0 px-1.5 py-0 text-[0.68rem] font-normal text-muted-foreground"
              >
                {template.exercises.length}{" "}
                {template.exercises.length === 1 ? "move" : "moves"}
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {formatExercisePreview(template.exercises)}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1 pr-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onToggleInspect(template.id)}
            title={isInspecting ? "Hide exercises" : "Inspect exercises"}
            aria-label={
              isInspecting
                ? `Hide exercises for ${template.name}`
                : `Inspect exercises for ${template.name}`
            }
            aria-expanded={isInspecting}
            className="size-7.5 rounded-lg text-muted-foreground hover:text-foreground"
          >
            {isInspecting ? (
              <EyeOff className="size-3.5" />
            ) : (
              <Eye className="size-3.5" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onEdit(template)}
            aria-label={`Edit ${template.name}`}
            className="size-7.5 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRequestDelete(template)}
            aria-label={`Delete ${template.name}`}
            className="size-7.5 rounded-lg text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      {isInspecting && (
        <div className="rounded-b-xl border-t border-border/60 bg-muted/20 px-4 py-3">
          <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Movement Checklist ({template.exercises.length})
          </p>
          {template.exercises.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No exercises added to this template.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              {template.exercises.map((exercise, idx) => (
                <li
                  key={`${exercise}-${idx}`}
                  className="flex items-center gap-2 rounded-md border border-border/50 bg-background/70 px-2.5 py-1.5 text-foreground/90"
                >
                  <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-muted text-[0.65rem] font-semibold text-muted-foreground">
                    {idx + 1}
                  </span>
                  <span className="truncate">{exercise}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
