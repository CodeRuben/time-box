"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LogIn, Plus } from "lucide-react";
import type {
  WorkoutTemplateDto,
  WorkoutTemplateInput,
  WorkoutTemplatePatchInput,
} from "@/lib/workout-templates/types";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRIMARY_DIALOG_ACTION_CLASS } from "../constants";
import { DeleteTemplateAlert } from "./delete-template-alert";
import {
  TemplateListItem,
  groupTemplatesByDiscipline,
} from "./template-list-item";
import { WorkoutTemplateForm } from "./workout-template-form";

type DialogMode = "list" | "create" | "edit";

interface TemplateSelectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: WorkoutTemplateDto[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  onSelectTemplate: (template: WorkoutTemplateDto) => void;
  onCreateTemplate: (input: WorkoutTemplateInput) => Promise<WorkoutTemplateDto>;
  onUpdateTemplate: (
    id: string,
    patch: WorkoutTemplatePatchInput,
  ) => Promise<WorkoutTemplateDto>;
  onDeleteTemplate: (id: string) => Promise<void>;
}

function UnauthenticatedTemplatesState() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <LogIn className="size-5" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          Sign in to create and save templates
        </p>
        <p className="text-xs text-muted-foreground">
          Custom workout templates are saved to your account so you can reuse
          them on any day.
        </p>
      </div>
      <Button asChild size="sm" className="mt-1">
        <Link href="/login">Sign in</Link>
      </Button>
    </div>
  );
}

function EmptyTemplatesState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-10 text-center">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">No templates yet</p>
        <p className="text-xs text-muted-foreground">
          Create a reusable workout template to add it to any day in one click.
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        onClick={onCreate}
        className={PRIMARY_DIALOG_ACTION_CLASS}
      >
        <Plus className="size-4" aria-hidden />
        Create template
      </Button>
    </div>
  );
}

export function TemplateSelectDialog({
  open,
  onOpenChange,
  templates,
  isLoading,
  isSaving,
  error,
  isAuthenticated,
  isAuthLoading,
  onSelectTemplate,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}: TemplateSelectDialogProps) {
  const [mode, setMode] = useState<DialogMode>("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] =
    useState<WorkoutTemplateDto | null>(null);
  const [templatePendingDelete, setTemplatePendingDelete] =
    useState<WorkoutTemplateDto | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const groupedTemplates = useMemo(
    () => groupTemplatesByDiscipline(templates),
    [templates],
  );

  const selectedTemplate =
    templates.find((item) => item.id === selectedId) ?? null;
  const effectiveSelectedId = selectedTemplate?.id ?? null;
  const effectivePreviewId = templates.some((item) => item.id === previewId)
    ? previewId
    : null;

  const resetDialogState = () => {
    setMode("list");
    setSelectedId(null);
    setPreviewId(null);
    setEditingTemplate(null);
    setIsDeleteAlertOpen(false);
    setTemplatePendingDelete(null);
    setDeleteError(null);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      resetDialogState();
    }
    onOpenChange(isOpen);
  };

  const handleSelect = (templateToSelect?: WorkoutTemplateDto | null) => {
    const target = templateToSelect ?? selectedTemplate;
    if (!target) return;
    onSelectTemplate(target);
    handleOpenChange(false);
  };

  const handleStartCreate = () => {
    setDeleteError(null);
    setEditingTemplate(null);
    setMode("create");
  };

  const handleStartEdit = (template: WorkoutTemplateDto) => {
    setDeleteError(null);
    setEditingTemplate(template);
    setMode("edit");
  };

  const handleBackToList = () => {
    setMode("list");
    setEditingTemplate(null);
  };

  const handleCreateSubmit = async (input: WorkoutTemplateInput) => {
    const created = await onCreateTemplate(input);
    setMode("list");
    setEditingTemplate(null);
    setSelectedId(created.id);
  };

  const handleEditSubmit = async (input: WorkoutTemplateInput) => {
    if (!editingTemplate) return;
    const updated = await onUpdateTemplate(editingTemplate.id, input);
    setMode("list");
    setEditingTemplate(null);
    setSelectedId(updated.id);
  };

  const handleRequestDelete = (template: WorkoutTemplateDto) => {
    setTemplatePendingDelete(template);
    setIsDeleteAlertOpen(true);
  };

  const handleConfirmDelete = async (id: string) => {
    setDeleteError(null);
    try {
      await onDeleteTemplate(id);
      if (effectiveSelectedId === id) {
        setSelectedId(null);
      }
      if (effectivePreviewId === id) {
        setPreviewId(null);
      }
      setIsDeleteAlertOpen(false);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete template.",
      );
      setIsDeleteAlertOpen(false);
    }
  };

  const handleToggleSelected = (templateId: string) => {
    setSelectedId((current) => (current === templateId ? null : templateId));
  };

  const handleToggleInspect = (templateId: string) => {
    setPreviewId((current) => (current === templateId ? null : templateId));
  };

  const headerTitle =
    mode === "create"
      ? "Create template"
      : mode === "edit"
        ? "Edit template"
        : "Workout templates";

  const showListHeaderAction =
    mode === "list" && isAuthenticated && !isAuthLoading;

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
          <div className="border-b border-border/60 bg-muted/15 px-6 py-4.5 pr-12 dark:border-border/75 dark:bg-muted/20">
            <DialogHeader className="flex-row items-center justify-between gap-3 space-y-0 text-left">
              <div className="flex min-w-0 items-center gap-2">
                {mode !== "list" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleBackToList}
                    disabled={isSaving}
                    aria-label="Back to templates"
                    className="-ml-2 size-8 shrink-0"
                  >
                    <ArrowLeft className="size-4" />
                  </Button>
                )}
                <DialogTitle className="truncate text-xl font-semibold tracking-tight">
                  {headerTitle}
                </DialogTitle>
              </div>
              {showListHeaderAction && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleStartCreate}
                  className="shrink-0"
                >
                  <Plus className="size-4" aria-hidden />
                  New template
                </Button>
              )}
            </DialogHeader>
          </div>

          {mode === "create" ? (
            <WorkoutTemplateForm
              key="create"
              isSaving={isSaving}
              onCancel={handleBackToList}
              onSubmit={handleCreateSubmit}
            />
          ) : mode === "edit" && editingTemplate ? (
            <WorkoutTemplateForm
              key={editingTemplate.id}
              initialTemplate={editingTemplate}
              isSaving={isSaving}
              onCancel={handleBackToList}
              onSubmit={handleEditSubmit}
            />
          ) : (
            <>
              <div className="scrollbar-themed max-h-[min(56vh,26rem)] overflow-y-auto bg-muted/5 px-3 py-3 sm:px-4 dark:bg-muted/20">
                {isAuthLoading || (isLoading && templates.length === 0) ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    Loading templates...
                  </div>
                ) : !isAuthenticated ? (
                  <UnauthenticatedTemplatesState />
                ) : (
                  <div className="flex flex-col gap-3">
                    {(error || deleteError) && (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                      >
                        {deleteError || error}
                      </div>
                    )}

                    {templates.length === 0 ? (
                      <EmptyTemplatesState onCreate={handleStartCreate} />
                    ) : (
                      groupedTemplates.map((group) => (
                        <div key={group.type} className="space-y-1.5">
                          <div className="flex items-center gap-2 px-1 pt-1 text-[0.68rem] font-bold uppercase tracking-wider text-muted-foreground">
                            {group.dotClass && (
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  group.dotClass,
                                )}
                              />
                            )}
                            <span>{group.label}</span>
                            <span className="font-normal text-muted-foreground/60">
                              ({group.items.length})
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {group.items.map((template) => (
                              <TemplateListItem
                                key={template.id}
                                template={template}
                                isSelected={effectiveSelectedId === template.id}
                                isInspecting={effectivePreviewId === template.id}
                                onToggleSelect={handleToggleSelected}
                                onToggleInspect={handleToggleInspect}
                                onEdit={handleStartEdit}
                                onRequestDelete={handleRequestDelete}
                              />
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {isAuthenticated && templates.length > 0 && (
                <DialogFooter className="flex-row items-center justify-between border-t border-border/60 bg-muted/10 px-6 py-4 sm:justify-between dark:border-border/75 dark:bg-muted/15">
                  <div className="mr-auto min-w-0 max-w-[260px] truncate text-left text-xs text-muted-foreground">
                    {selectedTemplate ? (
                      <span>
                        Selected:{" "}
                        <strong className="text-foreground">
                          {selectedTemplate.name}
                        </strong>
                      </span>
                    ) : (
                      "Click any routine to select"
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenChange(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleSelect(selectedTemplate)}
                      disabled={!selectedTemplate}
                      className={PRIMARY_DIALOG_ACTION_CLASS}
                    >
                      Add workout
                    </Button>
                  </div>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <DeleteTemplateAlert
        template={templatePendingDelete}
        open={isDeleteAlertOpen}
        isDeleting={isSaving}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isSaving) {
            setIsDeleteAlertOpen(false);
          }
        }}
        onConfirm={(id) => {
          void handleConfirmDelete(id);
        }}
      />
    </>
  );
}
