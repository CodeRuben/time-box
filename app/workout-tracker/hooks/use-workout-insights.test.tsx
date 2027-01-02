import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INSIGHT_DATE_SELECTION_STORAGE_KEY,
  WORKOUT_TYPES,
} from "@/lib/workout-insights";
import { saveWorkoutDayData } from "@/lib/use-workout-storage";
import { WorkoutInsightsFilters } from "../components/workout-insights-filters";
import { WorkoutInsightsMonthlyTable } from "../components/workout-insights-monthly-table";
import { WorkoutInsightsMonthlyTrend } from "../components/workout-insights-monthly-trend";
import { useWorkoutInsights } from "./use-workout-insights";

vi.mock("next-auth/react", () => ({
  useSession: () => ({ status: "unauthenticated" }),
}));

function InsightsHarness() {
  const insights = useWorkoutInsights();

  return (
    <div>
      <span data-testid="preset">{insights.preset ?? "custom"}</span>
      <span data-testid="range">
        {insights.startDate}..{insights.endDate}
      </span>
      <span data-testid="selected-types">
        {insights.selectedTypes.join(",")}
      </span>
      <span data-testid="total-entries">
        {insights.summary.totalWorkoutEntries}
      </span>
      <button
        type="button"
        onClick={() =>
          insights.applyCustomRange(
            new Date(2026, 10, 1),
            new Date(2026, 11, 31),
          )
        }
      >
        Apply Custom
      </button>
      <WorkoutInsightsFilters
        today={insights.today}
        preset={insights.preset}
        startDate={insights.startDate}
        endDate={insights.endDate}
        selectedTypes={insights.selectedTypes}
        availableTypes={insights.summary.availableTypes}
        onSelectPreset={insights.applyPreset}
        onSelectCustomRange={insights.applyCustomRange}
        onToggleType={insights.toggleType}
      />
      <WorkoutInsightsMonthlyTrend
        monthlyCounts={insights.summary.monthlyCounts}
        selectedTypes={insights.selectedTypes}
        mostActiveMonth={insights.summary.mostActiveMonth}
      />
      <WorkoutInsightsMonthlyTable
        monthlyCounts={insights.summary.monthlyCounts}
        selectedTypes={insights.selectedTypes}
        availableTypes={insights.summary.availableTypes}
      />
    </div>
  );
}

describe("useWorkoutInsights across a new year boundary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0, 0));
    localStorage.clear();

    saveWorkoutDayData(new Date(2026, 11, 15), {
      workouts: [
        {
          id: "w1",
          type: "resistance",
          name: "Upper body",
          createdAt: "2026-12-15T08:00:00.000Z",
          subtasks: [],
        },
        {
          id: "w2",
          type: "cardio",
          name: "Run",
          createdAt: "2026-12-15T09:00:00.000Z",
          subtasks: [],
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("keeps all workout types checked by default on Jan 1 and renders trends after switching to 90 days", () => {
    render(<InsightsHarness />);

    expect(screen.getByTestId("preset").textContent).toBe("year-to-date");
    expect(screen.getByTestId("selected-types").textContent).toBe(
      WORKOUT_TYPES.join(","),
    );
    expect(screen.getByTestId("total-entries").textContent).toBe("0");

    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox.getAttribute("data-state")).toBe("checked");
    }

    // Monthly breakdown table should not render an empty header-only table on empty YTD
    expect(screen.queryByRole("table")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Last 90 days" }));

    expect(screen.getByTestId("preset").textContent).toBe("last-90-days");
    expect(screen.getByTestId("selected-types").textContent).toBe(
      WORKOUT_TYPES.join(","),
    );
    expect(screen.getByTestId("total-entries").textContent).toBe("2");

    // Activity trend bar for December 2026 should have non-zero height
    const decBar = screen.getByRole("img", {
      name: "December 2026: 2 workouts",
    });
    expect(decBar.style.height).toBe("100%");

    // Monthly breakdown table includes year indicators when spanning 2026 -> 2027
    expect(screen.getByRole("table")).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "Dec '26" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "Jan '27" }),
    ).toBeTruthy();
  });

  it("remembers the selected preset in localStorage across remounts", () => {
    const { unmount } = render(<InsightsHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Last 12 months" }));
    expect(
      JSON.parse(
        localStorage.getItem(INSIGHT_DATE_SELECTION_STORAGE_KEY) ?? "null",
      ),
    ).toEqual({ type: "preset", preset: "last-12-months" });

    unmount();

    // Advance to the next day to verify presets recompute relative to today
    vi.setSystemTime(new Date(2027, 0, 2, 12, 0, 0));
    render(<InsightsHarness />);

    expect(screen.getByTestId("preset").textContent).toBe("last-12-months");
    expect(screen.getByTestId("range").textContent).toBe(
      "2026-02-02..2027-01-02",
    );
  });

  it("remembers a custom date range in localStorage across remounts", () => {
    const { unmount } = render(<InsightsHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Apply Custom" }));
    expect(screen.getByTestId("preset").textContent).toBe("custom");
    expect(screen.getByTestId("range").textContent).toBe(
      "2026-11-01..2026-12-31",
    );

    unmount();
    render(<InsightsHarness />);

    expect(screen.getByTestId("preset").textContent).toBe("custom");
    expect(screen.getByTestId("range").textContent).toBe(
      "2026-11-01..2026-12-31",
    );
    expect(screen.getByTestId("total-entries").textContent).toBe("2");
  });

  it("resets selected types when switching to a range with no overlapping workout types", () => {
    // Jan 1 has only cardio; Dec 15 has both resistance and cardio.
    saveWorkoutDayData(new Date(2027, 0, 1), {
      workouts: [
        {
          id: "w3",
          type: "cardio",
          name: "New Year Run",
          createdAt: "2027-01-01T08:00:00.000Z",
          subtasks: [],
        },
      ],
    });

    render(<InsightsHarness />);

    // Switch to 90 days (has resistance + cardio), uncheck cardio
    fireEvent.click(screen.getByRole("button", { name: "Last 90 days" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Cardio" }));
    expect(screen.getByTestId("selected-types").textContent).toBe(
      "resistance,hybrid,unknown",
    );

    // Switch back to YTD (only cardio exists) — selection should recover
    fireEvent.click(screen.getByRole("button", { name: "Year to date" }));
    expect(screen.getByTestId("selected-types").textContent).toBe(
      WORKOUT_TYPES.join(","),
    );
    expect(screen.getByTestId("total-entries").textContent).toBe("1");
  });
});
