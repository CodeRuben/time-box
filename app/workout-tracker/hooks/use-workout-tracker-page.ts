"use client";

import { useCallback, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  setMonth,
  setYear,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  type Workout,
  type WorkoutSubtaskStatus,
  type WorkoutType,
  useWorkoutStorage,
} from "@/lib/use-workout-storage";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";
import { usePreviousWorkouts } from "./use-previous-workouts";

function cycleSubtaskStatus(
  status: WorkoutSubtaskStatus,
): WorkoutSubtaskStatus {
  if (status === "pending") {
    return "completed";
  }
  if (status === "completed") {
    return "error";
  }
  return "pending";
}

function cycleWorkoutType(currentType: WorkoutType): WorkoutType {
  if (currentType === "unknown") {
    return "resistance";
  }
  if (currentType === "resistance") {
    return "cardio";
  }
  if (currentType === "cardio") {
    return "hybrid";
  }
  return "unknown";
}

function getCalendarDays(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end });
}

export function useWorkoutTrackerPage() {
  const today = useMemo(() => new Date(), []);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() =>
    startOfMonth(today),
  );
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

  const calendarDays = useMemo(
    () => getCalendarDays(calendarMonth),
    [calendarMonth],
  );
  const {
    data,
    isLoading,
    isInitialLoading,
    autosaveStatus,
    addWorkout,
    updateWorkout,
    deleteWorkout,
    clearWorkouts,
    getDaySummaryForDate,
  } = useWorkoutStorage(selectedDate, calendarDays);

  const {
    entries: previousWorkoutEntries,
    isLoading: isPreviousWorkoutsLoading,
    load: loadPreviousWorkouts,
  } = usePreviousWorkouts(selectedDate);

  const selectedDateLabel = useMemo(
    () => format(selectedDate, "EEEE, MMM d"),
    [selectedDate],
  );
  const selectedDateFullLabel = useMemo(
    () => format(selectedDate, "EEEE, MMMM d, yyyy"),
    [selectedDate],
  );

  const goToPreviousMonth = useCallback(() => {
    setCalendarMonth((prev) => subMonths(prev, 1));
  }, []);

  const goToNextMonth = useCallback(() => {
    setCalendarMonth((prev) => addMonths(prev, 1));
  }, []);

  const goToToday = useCallback(() => {
    setSelectedDate(today);
    setCalendarMonth(startOfMonth(today));
  }, [today]);

  const handleChangeMonthIndex = useCallback((monthIndex: number) => {
    setCalendarMonth((prev) => setMonth(prev, monthIndex));
  }, []);

  const handleChangeYear = useCallback((year: number) => {
    setCalendarMonth((prev) => setYear(prev, year));
  }, []);

  const handleSelectDate = useCallback(
    (day: Date) => {
      setSelectedDate(day);
      if (!isSameMonth(day, calendarMonth)) {
        setCalendarMonth(startOfMonth(day));
      }
    },
    [calendarMonth],
  );

  const handleClearSelectedDate = useCallback(() => {
    clearWorkouts();
  }, [clearWorkouts]);

  const handleAddWorkout = useCallback(() => {
    addWorkout({ type: "unknown", name: "" });
  }, [addWorkout]);

  const handleTemplateSelected = useCallback(
    (template: WorkoutTemplateDto) => {
      addWorkout({
        type: template.type,
        name: template.name,
        subtaskNames: template.exercises,
      });
    },
    [addWorkout],
  );

  const handleCopyPrevious = useCallback(
    (workout: Workout) => {
      addWorkout({
        type: workout.type,
        name: workout.name,
        subtaskNames: workout.subtasks.map((s) => s.name),
      });
    },
    [addWorkout],
  );

  const handleWorkoutNameChange = useCallback(
    (workoutId: string, name: string) => {
      updateWorkout(workoutId, (current) => ({ ...current, name }));
    },
    [updateWorkout],
  );

  const handleCycleWorkoutType = useCallback(
    (workoutId: string) => {
      updateWorkout(workoutId, (current) => ({
        ...current,
        type: cycleWorkoutType(current.type),
      }));
    },
    [updateWorkout],
  );

  const handleAddSubtask = useCallback(
    (workoutId: string) => {
      updateWorkout(workoutId, (current) => ({
        ...current,
        subtasks: [
          ...current.subtasks,
          {
            id: crypto.randomUUID(),
            name: "",
            status: "pending",
          },
        ],
      }));
    },
    [updateWorkout],
  );

  const handleSubtaskNameChange = useCallback(
    (workoutId: string, subtaskId: string, name: string) => {
      updateWorkout(workoutId, (current) => ({
        ...current,
        subtasks: current.subtasks.map((subtask) =>
          subtask.id === subtaskId ? { ...subtask, name } : subtask,
        ),
      }));
    },
    [updateWorkout],
  );

  const handleToggleSubtask = useCallback(
    (workoutId: string, subtaskId: string) => {
      updateWorkout(workoutId, (current) => ({
        ...current,
        subtasks: current.subtasks.map((subtask) =>
          subtask.id === subtaskId
            ? { ...subtask, status: cycleSubtaskStatus(subtask.status) }
            : subtask,
        ),
      }));
    },
    [updateWorkout],
  );

  const handleDeleteWorkout = useCallback(
    (workoutId: string) => {
      deleteWorkout(workoutId);
    },
    [deleteWorkout],
  );

  const handleDeleteSubtask = useCallback(
    (workoutId: string, subtaskId: string) => {
      updateWorkout(workoutId, (current) => ({
        ...current,
        subtasks: current.subtasks.filter(
          (subtask) => subtask.id !== subtaskId,
        ),
      }));
    },
    [updateWorkout],
  );

  return {
    calendarDays,
    calendarMonth,
    data,
    autosaveStatus,
    getDaySummaryForDate,
    isClearDialogOpen,
    isLoading,
    isInitialLoading,
    selectedDate,
    selectedDateLabel,
    selectedDateFullLabel,
    today,
    handleAddSubtask,
    handleAddWorkout,
    handleClearSelectedDate,
    handleCopyPrevious,
    handleCycleWorkoutType,
    handleDeleteWorkout,
    handleDeleteSubtask,
    handleSelectDate,
    handleSubtaskNameChange,
    handleTemplateSelected,
    handleToggleSubtask,
    handleWorkoutNameChange,
    isPreviousWorkoutsLoading,
    loadPreviousWorkouts,
    previousWorkoutEntries,
    setIsClearDialogOpen,
    goToPreviousMonth,
    goToNextMonth,
    goToToday,
    handleChangeMonthIndex,
    handleChangeYear,
  };
}
