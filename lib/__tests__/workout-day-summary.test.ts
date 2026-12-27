import { describe, expect, it } from "vitest";
import {
  EMPTY_CALENDAR_DAY_SUMMARY,
  getWorkoutDotTypesFromSummary,
  normalizeCalendarDaySummaries,
  summarizeWorkoutDayData,
} from "../workout-day-data";

describe("summarizeWorkoutDayData", () => {
  it("projects workout names and flags error subtasks", () => {
    const summary = summarizeWorkoutDayData({
      workouts: [
        {
          id: "w1",
          type: "resistance",
          name: "  Push Day  ",
          createdAt: "2026-12-15T07:00:00Z",
          subtasks: [
            { id: "s1", name: "Bench", status: "completed" },
            { id: "s2", name: "Press", status: "error" },
          ],
        },
        {
          id: "w2",
          type: "unknown",
          name: "",
          createdAt: "2026-12-15T08:00:00Z",
          subtasks: [],
        },
      ],
    });

    expect(summary).toEqual({
      workouts: [
        { id: "w1", name: "Push Day", type: "resistance" },
        { id: "w2", name: "Untitled workout", type: "unknown" },
      ],
      hasError: true,
    });
    expect(getWorkoutDotTypesFromSummary(summary)).toEqual(["resistance"]);
  });
});

describe("normalizeCalendarDaySummaries", () => {
  it("drops invalid workout previews and defaults missing fields", () => {
    expect(
      normalizeCalendarDaySummaries({
        "2026-12-15": {
          workouts: [
            { id: "w1", name: "Row", type: "cardio" },
            { id: "bad", name: "Nope", type: "other" },
          ],
          hasError: true,
        },
        "2026-12-16": null,
      }),
    ).toEqual({
      "2026-12-15": {
        workouts: [{ id: "w1", name: "Row", type: "cardio" }],
        hasError: true,
      },
      "2026-12-16": EMPTY_CALENDAR_DAY_SUMMARY,
    });
  });
});
