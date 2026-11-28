import { isWorkoutType, type WorkoutType } from "@/lib/workout-day-data";
import type {
  WorkoutTemplateInput,
  WorkoutTemplatePatchInput,
} from "@/lib/workout-templates/types";

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

const DEFAULT_WORKOUT_TEMPLATE_TYPE: WorkoutType = "unknown";
export const MAX_TEMPLATE_NAME_LENGTH = 120;
export const MAX_TEMPLATE_EXERCISES = 50;
export const MAX_EXERCISE_LENGTH = 200;

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return Boolean(raw) && typeof raw === "object" && !Array.isArray(raw);
}

function readRequiredName(
  body: Record<string, unknown>,
): ValidationResult<string> {
  if (!("name" in body) || typeof body.name !== "string") {
    return { ok: false, message: "Name is required" };
  }

  const name = body.name.trim();
  if (!name) {
    return { ok: false, message: "Name is required" };
  }

  if (name.length > MAX_TEMPLATE_NAME_LENGTH) {
    return {
      ok: false,
      message: `Name must be ${MAX_TEMPLATE_NAME_LENGTH} characters or fewer`,
    };
  }

  return { ok: true, value: name };
}

function readExercises(
  value: unknown,
): ValidationResult<string[]> {
  if (!Array.isArray(value)) {
    return { ok: false, message: "Exercises must be an array of strings" };
  }

  const normalized: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      return { ok: false, message: "Exercises must be an array of strings" };
    }
    const trimmed = item.trim();
    if (trimmed) {
      if (trimmed.length > MAX_EXERCISE_LENGTH) {
        return {
          ok: false,
          message: `Each exercise must be ${MAX_EXERCISE_LENGTH} characters or fewer`,
        };
      }
      normalized.push(trimmed);
    }
  }

  if (normalized.length > MAX_TEMPLATE_EXERCISES) {
    return {
      ok: false,
      message: `A template can have at most ${MAX_TEMPLATE_EXERCISES} exercises`,
    };
  }

  return { ok: true, value: normalized };
}

export function parseCreateBody(
  raw: unknown,
): ValidationResult<WorkoutTemplateInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, message: "Invalid request body" };
  }

  const body = raw;
  const nameResult = readRequiredName(body);
  if (!nameResult.ok) {
    return nameResult;
  }

  let type: WorkoutType = DEFAULT_WORKOUT_TEMPLATE_TYPE;
  if ("type" in body) {
    if (!isWorkoutType(body.type)) {
      return { ok: false, message: "Invalid workout type" };
    }
    type = body.type;
  }

  let exercises: string[] = [];
  if ("exercises" in body) {
    const exercisesResult = readExercises(body.exercises);
    if (!exercisesResult.ok) {
      return exercisesResult;
    }
    exercises = exercisesResult.value;
  }

  return {
    ok: true,
    value: {
      name: nameResult.value,
      type,
      exercises,
    },
  };
}

export function parsePatchBody(
  raw: unknown,
): ValidationResult<WorkoutTemplatePatchInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, message: "Invalid request body" };
  }

  const body = raw;
  const patch: WorkoutTemplatePatchInput = {};

  if ("name" in body) {
    const nameResult = readRequiredName(body);
    if (!nameResult.ok) {
      return nameResult;
    }
    patch.name = nameResult.value;
  }

  if ("type" in body) {
    if (!isWorkoutType(body.type)) {
      return { ok: false, message: "Invalid workout type" };
    }
    patch.type = body.type;
  }

  if ("exercises" in body) {
    const exercisesResult = readExercises(body.exercises);
    if (!exercisesResult.ok) {
      return exercisesResult;
    }
    patch.exercises = exercisesResult.value;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, message: "No fields to update" };
  }

  return { ok: true, value: patch };
}
