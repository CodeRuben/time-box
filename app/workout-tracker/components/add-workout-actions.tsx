"use client";

import { useState } from "react";
import { Copy, LayoutTemplate, Plus } from "lucide-react";
import type { Workout } from "@/lib/use-workout-storage";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";
import { Button } from "@/components/ui/button";
import type { PreviousWorkoutEntry } from "../hooks/use-previous-workouts";
import { useWorkoutTemplates } from "../hooks/use-workout-templates";
import { CopyWorkoutDialog } from "./copy-workout-dialog";
import { TemplateSelectDialog } from "./template-select-dialog";

interface AddWorkoutActionsProps {
  disabled?: boolean;
  onAddBlankWorkout: () => void;
  onSelectTemplate: (template: WorkoutTemplateDto) => void;
  onCopyPrevious: (workout: Workout) => void;
  previousWorkoutEntries: PreviousWorkoutEntry[];
  isPreviousWorkoutsLoading: boolean;
  onLoadPreviousWorkouts: () => void;
}

export function AddWorkoutActions({
  disabled = false,
  onAddBlankWorkout,
  onSelectTemplate,
  onCopyPrevious,
  previousWorkoutEntries,
  isPreviousWorkoutsLoading,
  onLoadPreviousWorkouts,
}: AddWorkoutActionsProps) {
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [isCopyDialogOpen, setIsCopyDialogOpen] = useState(false);
  const {
    templates,
    isLoading: isTemplatesLoading,
    isSaving: isTemplateSaving,
    error: templatesError,
    isAuthenticated,
    isAuthLoading,
    reload: reloadTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  } = useWorkoutTemplates();

  const handleOpenTemplates = () => {
    if (disabled) {
      return;
    }
    setIsTemplateDialogOpen(true);
    if (isAuthenticated) {
      void reloadTemplates();
    }
  };

  const handleOpenCopyDialog = () => {
    if (disabled) {
      return;
    }
    setIsCopyDialogOpen(true);
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={handleOpenTemplates}
          className="h-9 gap-1 bg-card px-2 text-xs"
        >
          <LayoutTemplate className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">Template</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={handleOpenCopyDialog}
          aria-label="Copy previous workout"
          title="Copy previous workout"
          className="h-9 gap-1 bg-card px-2 text-xs"
        >
          <Copy className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">Copy</span>
        </Button>
        <Button
          type="button"
          variant="default"
          size="sm"
          disabled={disabled}
          onClick={onAddBlankWorkout}
          className="h-9 gap-1 px-2 text-xs"
        >
          <Plus className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">New</span>
        </Button>
      </div>

      <TemplateSelectDialog
        open={isTemplateDialogOpen}
        onOpenChange={setIsTemplateDialogOpen}
        templates={templates}
        isLoading={isTemplatesLoading}
        isSaving={isTemplateSaving}
        error={templatesError}
        isAuthenticated={isAuthenticated}
        isAuthLoading={isAuthLoading}
        onSelectTemplate={onSelectTemplate}
        onCreateTemplate={createTemplate}
        onUpdateTemplate={updateTemplate}
        onDeleteTemplate={deleteTemplate}
      />
      <CopyWorkoutDialog
        open={isCopyDialogOpen}
        onOpenChange={setIsCopyDialogOpen}
        entries={previousWorkoutEntries}
        isLoading={isPreviousWorkoutsLoading}
        onLoad={onLoadPreviousWorkouts}
        onSelectWorkout={onCopyPrevious}
      />
    </>
  );
}
