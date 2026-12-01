import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getStorageKey,
  getDefaultData,
  copyPlannerDataFromPreviousDay,
  hasCopyablePlannerData,
  loadPlannerData,
  savePlannerData,
  type CopyPreviousDayOptions,
  type PlannerData,
} from "../use-planner-storage";

describe("getStorageKey", () => {
  it("generates correct format for a date", () => {
    const date = new Date(2026, 0, 31);
    expect(getStorageKey(date)).toBe("planner-2026-01-31");
  });

  it("pads single-digit months and days with zeros", () => {
    const date = new Date(2026, 4, 5);
    expect(getStorageKey(date)).toBe("planner-2026-05-05");
  });

  it("handles December correctly (month index 11)", () => {
    const date = new Date(2026, 11, 25);
    expect(getStorageKey(date)).toBe("planner-2026-12-25");
  });
});

describe("getDefaultData", () => {
  it("returns empty brain dump", () => {
    const data = getDefaultData();
    expect(data.brainDump).toBe("");
  });

  it("returns empty focus list", () => {
    const data = getDefaultData();
    expect(data.focusList).toEqual([]);
  });
});

describe("copyPlannerDataFromPreviousDay", () => {
  const baseOptions: CopyPreviousDayOptions = {
    includeBrainDump: false,
    includeFocusList: true,
    onlyUnfinished: true,
    mode: "merge",
  };

  it("replaces only the selected sections", () => {
    const current: PlannerData = {
      brainDump: "Today",
      focusList: [],
    };
    const previous: PlannerData = {
      brainDump: "Yesterday",
      focusList: [],
    };

    const result = copyPlannerDataFromPreviousDay(current, previous, {
      ...baseOptions,
      includeBrainDump: true,
      includeFocusList: false,
      onlyUnfinished: false,
      mode: "replace",
    });

    expect(result.brainDump).toBe("Yesterday");
  });

  it("copies unfinished focus list items with new ids and dedupes on merge", () => {
    const current: PlannerData = {
      ...getDefaultData(),
      focusList: [
        {
          id: "current-focus",
          status: "todo",
          order: 0,
          source: { type: "brain_dump", text: "Already here" },
        },
      ],
    };
    const previous: PlannerData = {
      ...getDefaultData(),
      focusList: [
        {
          id: "todo-focus",
          status: "todo",
          order: 0,
          source: { type: "brain_dump", text: "Carry over" },
        },
        {
          id: "done-focus",
          status: "complete",
          order: 0,
          source: { type: "brain_dump", text: "Finished" },
        },
        {
          id: "duplicate-focus",
          status: "todo",
          order: 1,
          source: { type: "brain_dump", text: "Already here" },
        },
      ],
    };

    const result = copyPlannerDataFromPreviousDay(current, previous, {
      includeBrainDump: false,
      includeFocusList: true,
      onlyUnfinished: true,
      mode: "merge",
    });

    expect(result.focusList).toHaveLength(2);
    expect(result.focusList.map((item) => item.source)).toEqual([
      { type: "brain_dump", text: "Already here" },
      { type: "brain_dump", text: "Carry over" },
    ]);
    expect(result.focusList[1]?.id).not.toBe("todo-focus");
  });

  it("replaces the focus list when mode is replace", () => {
    const current: PlannerData = {
      ...getDefaultData(),
      focusList: [
        {
          id: "current-focus",
          status: "todo",
          order: 0,
          source: { type: "brain_dump", text: "Current item" },
        },
      ],
    };
    const previous: PlannerData = {
      ...getDefaultData(),
      focusList: [
        {
          id: "previous-focus",
          status: "todo",
          order: 0,
          source: { type: "brain_dump", text: "Previous item" },
        },
      ],
    };

    const result = copyPlannerDataFromPreviousDay(current, previous, {
      includeBrainDump: false,
      includeFocusList: true,
      onlyUnfinished: true,
      mode: "replace",
    });

    expect(result.focusList).toHaveLength(1);
    expect(result.focusList[0]?.source).toEqual({
      type: "brain_dump",
      text: "Previous item",
    });
    expect(result.focusList[0]?.id).not.toBe("previous-focus");
  });
});

describe("hasCopyablePlannerData", () => {
  const previous: PlannerData = {
    brainDump: "Notes",
    focusList: [
      {
        id: "done-focus",
        status: "complete",
        order: 0,
        source: { type: "brain_dump", text: "Done item" },
      },
    ],
  };

  it("returns false when focus list has only completed items", () => {
    expect(
      hasCopyablePlannerData(previous, {
        includeBrainDump: false,
        includeFocusList: true,
        onlyUnfinished: true,
        mode: "merge",
      })
    ).toBe(false);
  });

  it("returns true when selected focus list has todo items", () => {
    expect(
      hasCopyablePlannerData(
        {
          ...previous,
          focusList: [
            {
              id: "todo-focus",
              status: "todo",
              order: 0,
              source: { type: "brain_dump", text: "Carry over" },
            },
          ],
        },
        {
          includeBrainDump: false,
          includeFocusList: true,
          onlyUnfinished: true,
          mode: "merge",
        }
      )
    ).toBe(true);
  });

  it("returns true when selected brain dump has content", () => {
    expect(
      hasCopyablePlannerData(previous, {
        includeBrainDump: true,
        includeFocusList: false,
        onlyUnfinished: true,
        mode: "merge",
      })
    ).toBe(true);
  });
});

describe("loadPlannerData", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when no data exists", () => {
    const result = loadPlannerData(new Date(2026, 0, 31));
    expect(result).toBeNull();
  });

  it("loads existing planner data and ignores legacy topPriorities fields", () => {
    const date = new Date(2026, 0, 31);
    const testData = {
      topPriorities: [
        { id: "1", name: "Legacy priority", completed: false, subtasks: [] },
      ],
      brainDump: "Test dump",
      focusList: [],
    };
    localStorage.setItem("planner-2026-01-31", JSON.stringify(testData));

    const result = loadPlannerData(date);
    expect(result?.brainDump).toBe("Test dump");
    expect(result?.focusList).toEqual([]);
  });

  it("defaults missing focusList to an empty array", () => {
    const date = new Date(2026, 0, 31);
    localStorage.setItem("planner-2026-01-31", JSON.stringify({ brainDump: "" }));

    const result = loadPlannerData(date);
    expect(result?.focusList).toEqual([]);
  });

  it("loads persisted focus list items", () => {
    const date = new Date(2026, 0, 31);
    const testData = {
      brainDump: "",
      focusList: [
        {
          id: "focus-1",
          status: "todo",
          order: 0,
          source: { type: "brain_dump", text: "Ship it" },
        },
      ],
    };
    localStorage.setItem("planner-2026-01-31", JSON.stringify(testData));

    const result = loadPlannerData(date);
    expect(result?.focusList).toHaveLength(1);
    expect(result?.focusList[0]).toMatchObject({
      id: "focus-1",
      status: "todo",
      source: { type: "brain_dump", text: "Ship it" },
    });
  });

  it("returns null for malformed JSON", () => {
    const date = new Date(2026, 0, 31);
    localStorage.setItem("planner-2026-01-31", "not valid json{");

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = loadPlannerData(date);
    expect(result).toBeNull();
    consoleSpy.mockRestore();
  });
});

describe("savePlannerData", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves data to localStorage with correct key", () => {
    const date = new Date(2026, 0, 31);
    const data = {
      ...getDefaultData(),
      brainDump: "Test",
    };

    savePlannerData(date, data);

    const stored = localStorage.getItem("planner-2026-01-31");
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored!);
    expect(parsed.brainDump).toBe("Test");
  });

  it("adds lastSaved timestamp", () => {
    const date = new Date(2026, 0, 31);
    const data = getDefaultData();

    savePlannerData(date, data);

    const stored = localStorage.getItem("planner-2026-01-31");
    const parsed = JSON.parse(stored!);
    expect(parsed.lastSaved).toBeDefined();
    expect(new Date(parsed.lastSaved).getTime()).toBeLessThanOrEqual(
      Date.now()
    );
  });
});
