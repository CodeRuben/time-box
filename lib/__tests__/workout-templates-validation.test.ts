import { describe, expect, it } from "vitest";
import { toWorkoutTemplateDto } from "../workout-templates/dto";
import {
  MAX_EXERCISE_LENGTH,
  MAX_TEMPLATE_EXERCISES,
  MAX_TEMPLATE_NAME_LENGTH,
  parseCreateBody,
  parsePatchBody,
} from "../workout-templates/validation";

describe("parseCreateBody", () => {
  it("requires trimmed name, defaults type to unknown, and allows empty exercises", () => {
    expect(
      parseCreateBody({
        name: "  Push Day  ",
      }),
    ).toEqual({
      ok: true,
      value: {
        name: "Push Day",
        type: "unknown",
        exercises: [],
      },
    });
  });

  it("trims exercises and strips blank entries while preserving order", () => {
    expect(
      parseCreateBody({
        name: "Upper Body",
        type: "resistance",
        exercises: ["  12 Pushups  ", "", "   ", "10 Pullups"],
      }),
    ).toEqual({
      ok: true,
      value: {
        name: "Upper Body",
        type: "resistance",
        exercises: ["12 Pushups", "10 Pullups"],
      },
    });
  });

  it("accepts all four workout types", () => {
    for (const type of ["unknown", "resistance", "cardio", "hybrid"] as const) {
      expect(
        parseCreateBody({
          name: "Session",
          type,
          exercises: [],
        }),
      ).toEqual({
        ok: true,
        value: { name: "Session", type, exercises: [] },
      });
    }
  });

  it("rejects blank name, invalid workout types, and non-string exercises", () => {
    expect(parseCreateBody({ name: "   " }).ok).toBe(false);
    expect(parseCreateBody({ name: 123 }).ok).toBe(false);
    expect(parseCreateBody({ name: "Run", type: "strength" }).ok).toBe(false);
    expect(parseCreateBody({ name: "Run", exercises: "5k" }).ok).toBe(false);
    expect(parseCreateBody({ name: "Run", exercises: ["5k", 42] }).ok).toBe(
      false,
    );
    expect(parseCreateBody(null).ok).toBe(false);
    expect(parseCreateBody([]).ok).toBe(false);
  });

  it("enforces max lengths and max exercise count", () => {
    expect(
      parseCreateBody({ name: "a".repeat(MAX_TEMPLATE_NAME_LENGTH + 1) }).ok,
    ).toBe(false);
    expect(
      parseCreateBody({
        name: "Valid",
        exercises: ["x".repeat(MAX_EXERCISE_LENGTH + 1)],
      }).ok,
    ).toBe(false);
    expect(
      parseCreateBody({
        name: "Valid",
        exercises: Array.from(
          { length: MAX_TEMPLATE_EXERCISES + 1 },
          (_, i) => `Exercise ${i}`,
        ),
      }).ok,
    ).toBe(false);
  });
});

describe("parsePatchBody", () => {
  it("accepts partial patches and normalizes name and exercises", () => {
    expect(parsePatchBody({ name: "  Leg Day  " })).toEqual({
      ok: true,
      value: { name: "Leg Day" },
    });

    expect(parsePatchBody({ type: "cardio" })).toEqual({
      ok: true,
      value: { type: "cardio" },
    });

    expect(
      parsePatchBody({ exercises: ["  Squats ", "", "Lunges"] }),
    ).toEqual({
      ok: true,
      value: { exercises: ["Squats", "Lunges"] },
    });
  });

  it("rejects empty patches, blank name, invalid type, and invalid exercises", () => {
    expect(parsePatchBody({}).ok).toBe(false);
    expect(parsePatchBody({ name: "   " }).ok).toBe(false);
    expect(parsePatchBody({ name: 5 }).ok).toBe(false);
    expect(parsePatchBody({ type: "invalid" }).ok).toBe(false);
    expect(parsePatchBody({ exercises: [1] }).ok).toBe(false);
    expect(parsePatchBody(null).ok).toBe(false);
    expect(parsePatchBody([]).ok).toBe(false);
  });
});

describe("toWorkoutTemplateDto", () => {
  const createdAt = new Date("2026-11-27T12:00:00.000Z");
  const updatedAt = new Date("2026-11-27T13:00:00.000Z");

  it("maps valid database rows to DTOs", () => {
    expect(
      toWorkoutTemplateDto({
        id: "tpl_1",
        name: "HIIT Circuit",
        type: "hybrid",
        exercises: JSON.stringify(["10 Burpees", "20 Mountain Climbers"]),
        createdAt,
        updatedAt,
      }),
    ).toEqual({
      id: "tpl_1",
      name: "HIIT Circuit",
      type: "hybrid",
      exercises: ["10 Burpees", "20 Mountain Climbers"],
      createdAt: "2026-11-27T12:00:00.000Z",
      updatedAt: "2026-11-27T13:00:00.000Z",
    });
  });

  it("throws on invalid stored type or malformed exercises JSON", () => {
    expect(() =>
      toWorkoutTemplateDto({
        id: "tpl_2",
        name: "Broken",
        type: "bogus",
        exercises: "[]",
        createdAt,
        updatedAt,
      }),
    ).toThrow();

    expect(() =>
      toWorkoutTemplateDto({
        id: "tpl_3",
        name: "Broken JSON",
        type: "cardio",
        exercises: "{not-json",
        createdAt,
        updatedAt,
      }),
    ).toThrow();

    expect(() =>
      toWorkoutTemplateDto({
        id: "tpl_4",
        name: "Non-string items",
        type: "cardio",
        exercises: JSON.stringify(["Run", 10]),
        createdAt,
        updatedAt,
      }),
    ).toThrow();
  });
});
