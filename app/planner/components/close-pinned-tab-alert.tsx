"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { countPinnedTabLines, type PinnedNoteTab } from "@/lib/pinned-notes";

interface ClosePinnedTabAlertProps {
  tab: PinnedNoteTab | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string) => void;
}

export function ClosePinnedTabAlert({
  tab,
  open,
  onOpenChange,
  onConfirm,
}: ClosePinnedTabAlertProps) {
  if (!tab) return null;

  const lineCount = countPinnedTabLines(tab.content);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Close &quot;{tab.label}&quot; tab?</AlertDialogTitle>
          <AlertDialogDescription>
            This tab contains {lineCount}{" "}
            {lineCount === 1 ? "line" : "lines"} of notes. Closing it will
            permanently delete its contents. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm(tab.id);
              onOpenChange(false);
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Close tab
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
