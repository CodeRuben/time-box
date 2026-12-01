import { describe, expect, it } from "vitest";
import {
  createCustomFocusItemSource,
  getFocusItemSourceKey,
} from "../focus-item-source";

describe("getFocusItemSourceKey", () => {
  it("normalizes brain dump text for dedupe keys", () => {
    expect(
      getFocusItemSourceKey({
        type: "brain_dump",
        text: "  Ship Feature  ",
      })
    ).toBe("brain:ship feature");
  });

  it("keys recurring tasks by occurrence id", () => {
    expect(
      getFocusItemSourceKey({
        type: "recurring_task",
        recurringTaskId: "task-1",
        occurrenceId: "occ-1",
        label: "Code review",
      })
    ).toBe("recurring:occ-1");
  });

  it("keys custom items by normalized label", () => {
    expect(
      getFocusItemSourceKey({
        type: "custom",
        label: "  Ship Feature  ",
      })
    ).toBe("custom:ship feature");
  });
});

describe("createCustomFocusItemSource", () => {
  it("snapshots a trimmed label", () => {
    expect(createCustomFocusItemSource("  Follow up with legal  ")).toEqual({
      type: "custom",
      label: "Follow up with legal",
    });
  });
});
