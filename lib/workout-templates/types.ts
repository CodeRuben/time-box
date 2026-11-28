import type { WorkoutType } from "@/lib/workout-day-data";

export interface WorkoutTemplateDto {
  id: string;
  name: string;
  type: WorkoutType;
  exercises: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutTemplateInput {
  name: string;
  type: WorkoutType;
  exercises: string[];
}

export interface WorkoutTemplatePatchInput {
  name?: string;
  type?: WorkoutType;
  exercises?: string[];
}
