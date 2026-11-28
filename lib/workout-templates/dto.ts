import { isWorkoutType } from "@/lib/workout-day-data";
import type { WorkoutTemplateDto } from "@/lib/workout-templates/types";

function parseStoredExercises(raw: string, templateId: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid exercises JSON stored for template ${templateId}`);
  }

  if (
    !Array.isArray(parsed) ||
    !parsed.every((item): item is string => typeof item === "string")
  ) {
    throw new Error(`Invalid exercises list stored for template ${templateId}`);
  }

  return parsed;
}

export function toWorkoutTemplateDto(row: {
  id: string;
  name: string;
  type: string;
  exercises: string;
  createdAt: Date;
  updatedAt: Date;
}): WorkoutTemplateDto {
  if (!isWorkoutType(row.type)) {
    throw new Error(`Invalid workout type stored for template ${row.id}`);
  }

  return {
    id: row.id,
    name: row.name,
    type: row.type,
    exercises: parseStoredExercises(row.exercises, row.id),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
