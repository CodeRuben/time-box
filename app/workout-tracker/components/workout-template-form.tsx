"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { WORKOUT_TYPES, type WorkoutType } from "@/lib/workout-day-data";
import type {
  WorkoutTemplateDto,
  WorkoutTemplateInput,
} from "@/lib/workout-templates/types";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  PRIMARY_DIALOG_ACTION_CLASS,
  getWorkoutTypeDisplay,
} from "../constants";
import { WorkoutTypeBadge } from "./workout-type-icon";

interface ExerciseDraft {
  id: string;
  value: string;
}

interface WorkoutTemplateFormProps {
  initialTemplate?: WorkoutTemplateDto | null;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: WorkoutTemplateInput) => Promise<void>;
}

function createInitialExercises(
  initialTemplate?: WorkoutTemplateDto | null,
): ExerciseDraft[] {
  if (!initialTemplate || initialTemplate.exercises.length === 0) {
    return [];
  }

  return initialTemplate.exercises.map((exercise, index) => ({
    id: `${initialTemplate.id}-${index}`,
    value: exercise,
  }));
}

export function WorkoutTemplateForm({
  initialTemplate,
  isSaving,
  onCancel,
  onSubmit,
}: WorkoutTemplateFormProps) {
  const [name, setName] = useState(initialTemplate?.name ?? "");
  const [type, setType] = useState<WorkoutType>(
    initialTemplate?.type ?? "resistance",
  );
  const [exercises, setExercises] = useState<ExerciseDraft[]>(() =>
    createInitialExercises(initialTemplate),
  );
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = Boolean(initialTemplate);

  const handleAddExercise = () => {
    setExercises((prev) => [...prev, { id: crypto.randomUUID(), value: "" }]);
  };

  const handleExerciseChange = (id: string, value: string) => {
    setExercises((prev) =>
      prev.map((item) => (item.id === id ? { ...item, value } : item)),
    );
  };

  const handleRemoveExercise = (id: string) => {
    setExercises((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Template name is required.");
      return;
    }

    setFormError(null);
    const cleanedExercises = exercises
      .map((item) => item.value.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        name: trimmedName,
        type,
        exercises: cleanedExercises,
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save template.",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="scrollbar-themed max-h-[min(56vh,24rem)] space-y-5 overflow-y-auto px-6 py-5">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="workout-template-name">Template name</Label>
          <Input
            id="workout-template-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (formError) {
                setFormError(null);
              }
            }}
            placeholder="e.g. Upper Body Strength"
            autoFocus
            disabled={isSaving}
          />
        </div>

        <div className="space-y-2">
          <Label>Workout type</Label>
          <div className="grid grid-cols-2 gap-2">
            {WORKOUT_TYPES.map((option) => {
              const isSelected = type === option;
              const { label } = getWorkoutTypeDisplay(option);

              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isSaving}
                  onClick={() => setType(option)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-[color,background-color,border-color,scale] duration-150 ease-out-quint active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isSelected
                      ? "border-primary/50 bg-primary/[0.08] font-medium text-foreground ring-1 ring-primary/20"
                      : "border-border/70 bg-card text-muted-foreground hover:border-border hover:bg-muted/30 hover:text-foreground",
                  )}
                >
                  <WorkoutTypeBadge type={option} size="sm" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Exercises</Label>
            <span className="text-xs text-muted-foreground">Optional</span>
          </div>

          <div className="space-y-2">
            {exercises.map((exercise, index) => (
              <div key={exercise.id} className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                  {index + 1}
                </span>
                <Input
                  value={exercise.value}
                  onChange={(event) =>
                    handleExerciseChange(exercise.id, event.target.value)
                  }
                  placeholder={`Exercise ${index + 1}`}
                  disabled={isSaving}
                  className="h-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isSaving}
                  onClick={() => handleRemoveExercise(exercise.id)}
                  aria-label={`Remove exercise ${index + 1}`}
                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={handleAddExercise}
              className="h-9 w-full justify-center rounded-lg border border-dashed bg-background/50 text-muted-foreground hover:bg-accent/50"
            >
              <Plus className="size-4" aria-hidden />
              Add exercise
            </Button>
          </div>
        </div>
      </div>

      <DialogFooter className="gap-2 border-t border-border/60 bg-muted/10 px-6 py-4 sm:justify-end dark:border-border/75 dark:bg-muted/15">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className={PRIMARY_DIALOG_ACTION_CLASS}
        >
          {isSaving
            ? "Saving..."
            : isEditing
              ? "Save changes"
              : "Save template"}
        </Button>
      </DialogFooter>
    </form>
  );
}
