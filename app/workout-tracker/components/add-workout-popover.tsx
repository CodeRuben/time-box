"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Workout } from "@/lib/use-workout-storage";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { PreviousWorkoutEntry } from "../hooks/use-previous-workouts";
import { useWorkoutTemplates } from "../hooks/use-workout-templates";
import { TemplateSelectDialog } from "./template-select-dialog";
import { CopyWorkoutDialog } from "./copy-workout-dialog";

const menuItemClass =
  "relative flex w-full cursor-pointer items-center rounded-sm py-1.5 pl-2 pr-2 text-left text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50";

interface AddWorkoutPopoverProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddBlankWorkout: () => void;
  onSelectTemplate: (template: WorkoutTemplateDto) => void;
  onCopyPrevious: (workout: Workout) => void;
  previousWorkoutEntries: PreviousWorkoutEntry[];
  isPreviousWorkoutsLoading: boolean;
  onLoadPreviousWorkouts: () => void;
}

export function AddWorkoutPopover({
  isOpen,
  onOpenChange,
  onAddBlankWorkout,
  onSelectTemplate,
  onCopyPrevious,
  previousWorkoutEntries,
  isPreviousWorkoutsLoading,
  onLoadPreviousWorkouts,
}: AddWorkoutPopoverProps) {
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

  const handleTemplatesClick = () => {
    onOpenChange(false);
    setIsTemplateDialogOpen(true);
    if (isAuthenticated) {
      void reloadTemplates();
    }
  };

  const handleCopyPreviousClick = () => {
    onOpenChange(false);
    setIsCopyDialogOpen(true);
  };

  const handleNewWorkoutClick = () => {
    onAddBlankWorkout();
    onOpenChange(false);
  };

  const handleCopySelect = (workout: Workout) => {
    onCopyPrevious(workout);
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="default"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className="w-full"
          >
            <Plus className="size-4 shrink-0" aria-hidden />
            <span>Add workout</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={4}
          className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] border bg-popover p-1 text-popover-foreground shadow-md"
        >
          <div role="listbox" className="flex flex-col gap-0.5">
            <button
              type="button"
              role="option"
              aria-selected={false}
              className={menuItemClass}
              onClick={handleTemplatesClick}
            >
              Templates
            </button>
            <button
              type="button"
              role="option"
              aria-selected={false}
              className={menuItemClass}
              onClick={handleCopyPreviousClick}
            >
              Copy previous
            </button>
            <button
              type="button"
              role="option"
              aria-selected={false}
              className={menuItemClass}
              onClick={handleNewWorkoutClick}
            >
              New workout
            </button>
          </div>
        </PopoverContent>
      </Popover>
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
        onSelectWorkout={handleCopySelect}
      />
    </>
  );
}
