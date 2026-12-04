import { describe, expect, it } from "vitest";
import {
  closePinnedTab,
  countPinnedTabLines,
  createPinnedTab,
  extractPromotableNoteLines,
  GENERAL_TAB_ID,
  getDefaultPinnedNotesData,
  hasPinnedTabContent,
  hydratePinnedNotesData,
  MAX_PINNED_NOTE_TABS,
  MAX_PINNED_TAB_LABEL_LENGTH,
  renamePinnedTab,
  selectPinnedTab,
  updatePinnedTabContent,
} from "../pinned-notes";

describe("getDefaultPinnedNotesData", () => {
  it("starts with General (locked), Waiting On, and Links tabs", () => {
    const data = getDefaultPinnedNotesData();

    expect(data.activeTabId).toBe(GENERAL_TAB_ID);
    expect(data.tabs.map((t) => t.label)).toEqual([
      "General",
      "Waiting On",
      "Links",
    ]);
    expect(data.tabs[0]).toMatchObject({ id: GENERAL_TAB_ID, locked: true });
    expect(data.tabs[1]?.locked).toBeUndefined();
    expect(data.tabs[2]?.locked).toBeUndefined();
  });
});

describe("hydratePinnedNotesData", () => {
  it("returns null for invalid payloads", () => {
    expect(hydratePinnedNotesData(null)).toBeNull();
    expect(hydratePinnedNotesData({})).toBeNull();
    expect(hydratePinnedNotesData({ tabs: "not-an-array" })).toBeNull();
  });

  it("always ensures the locked General tab exists first", () => {
    const result = hydratePinnedNotesData({
      tabs: [{ id: "custom-1", label: "Work", content: "Hello" }],
      activeTabId: "custom-1",
    });

    expect(result?.tabs[0]).toEqual({
      id: GENERAL_TAB_ID,
      label: "General",
      content: "",
      locked: true,
    });
    expect(result?.tabs[1]).toEqual({
      id: "custom-1",
      label: "Work",
      content: "Hello",
    });
    expect(result?.activeTabId).toBe("custom-1");
  });

  it("enforces General tab name even if tampered in stored payload", () => {
    const result = hydratePinnedNotesData({
      tabs: [{ id: GENERAL_TAB_ID, label: "Renamed", content: "Keep me" }],
      activeTabId: GENERAL_TAB_ID,
    });

    expect(result?.tabs[0]).toEqual({
      id: GENERAL_TAB_ID,
      label: "General",
      content: "Keep me",
      locked: true,
    });
  });

  it("preserves General tab content even when it appears after MAX_PINNED_NOTE_TABS other tabs", () => {
    const otherTabs = Array.from({ length: MAX_PINNED_NOTE_TABS + 2 }, (_, i) => ({
      id: `tab-${i}`,
      label: `Tab ${i}`,
      content: `Body ${i}`,
    }));

    const result = hydratePinnedNotesData({
      tabs: [
        ...otherTabs,
        { id: GENERAL_TAB_ID, label: "General", content: "Important general notes" },
      ],
      activeTabId: GENERAL_TAB_ID,
    });

    expect(result?.tabs).toHaveLength(MAX_PINNED_NOTE_TABS);
    expect(result?.tabs[0]).toEqual({
      id: GENERAL_TAB_ID,
      label: "General",
      content: "Important general notes",
      locked: true,
    });
  });

  it("caps tabs at MAX_PINNED_NOTE_TABS and falls back activeTabId to general", () => {
    const tabs = Array.from({ length: MAX_PINNED_NOTE_TABS + 3 }, (_, i) => ({
      id: i === 0 ? GENERAL_TAB_ID : `tab-${i}`,
      label: `Tab ${i}`,
      content: "",
    }));

    const result = hydratePinnedNotesData({
      tabs,
      activeTabId: "missing-tab",
    });

    expect(result?.tabs).toHaveLength(MAX_PINNED_NOTE_TABS);
    expect(result?.activeTabId).toBe(GENERAL_TAB_ID);
  });
});

describe("pinned tab transitions", () => {
  it("selects an existing tab and ignores missing ids", () => {
    const data = getDefaultPinnedNotesData();
    expect(selectPinnedTab(data, "links").activeTabId).toBe("links");
    expect(selectPinnedTab(data, "does-not-exist")).toBe(data);
  });

  it("updates content for the targeted tab only", () => {
    const data = getDefaultPinnedNotesData();
    const updated = updatePinnedTabContent(data, "waiting-on", "• Ping Alex");

    expect(updated.tabs.find((t) => t.id === "waiting-on")?.content).toBe(
      "• Ping Alex"
    );
    expect(updated.tabs[0].content).toBe("");
  });

  it("creates tabs up to MAX_PINNED_NOTE_TABS and truncates long labels", () => {
    let data = getDefaultPinnedNotesData();
    const longLabel = "A".repeat(MAX_PINNED_TAB_LABEL_LENGTH + 10);
    data = createPinnedTab(data, `  ${longLabel}  `, "tab-4");

    expect(data.activeTabId).toBe("tab-4");
    expect(data.tabs.find((t) => t.id === "tab-4")?.label).toHaveLength(
      MAX_PINNED_TAB_LABEL_LENGTH
    );

    data = createPinnedTab(data, "Tab 5", "tab-5");
    data = createPinnedTab(data, "Tab 6", "tab-6");
    const capped = createPinnedTab(data, "Tab 7", "tab-7");

    expect(capped.tabs).toHaveLength(MAX_PINNED_NOTE_TABS);
    expect(capped).toBe(data);
  });

  it("renames unlocked tabs and refuses to rename the locked General tab", () => {
    const data = getDefaultPinnedNotesData();
    const renamed = renamePinnedTab(data, "links", "  Bookmarks  ");
    expect(renamed.tabs.find((t) => t.id === "links")?.label).toBe("Bookmarks");

    const attemptedGeneral = renamePinnedTab(data, GENERAL_TAB_ID, "Other");
    expect(attemptedGeneral.tabs[0].label).toBe("General");
  });

  it("closes unlocked tabs, falls back activeTabId to General, and protects locked tabs", () => {
    const data = selectPinnedTab(getDefaultPinnedNotesData(), "links");
    const closed = closePinnedTab(data, "links");

    expect(closed.tabs.map((t) => t.id)).toEqual([GENERAL_TAB_ID, "waiting-on"]);
    expect(closed.activeTabId).toBe(GENERAL_TAB_ID);

    const attemptedGeneral = closePinnedTab(closed, GENERAL_TAB_ID);
    expect(attemptedGeneral).toBe(closed);
  });
});

describe("countPinnedTabLines and hasPinnedTabContent", () => {
  it("treats empty and whitespace-only content as empty", () => {
    expect(countPinnedTabLines("")).toBe(0);
    expect(countPinnedTabLines("   \n\t\r\n  ")).toBe(0);
    expect(hasPinnedTabContent({ content: "" })).toBe(false);
    expect(hasPinnedTabContent({ content: "  \n\n  " })).toBe(false);
  });

  it("counts non-empty lines across LF and CRLF", () => {
    const content = "• First item\r\n\r\n  Second item  \nhttps://example.com\n";
    expect(countPinnedTabLines(content)).toBe(3);
    expect(hasPinnedTabContent({ content })).toBe(true);
  });
});

describe("extractPromotableNoteLines", () => {
  it("strips bullet prefixes, skips URLs and blanks, and dedupes case-insensitively", () => {
    const content = `• Sync with Alex on nav
- Review Q4 notes
https://linear.app/timebox/cycle-14
* sync with alex on nav

  Follow up with Elena  `;

    expect(extractPromotableNoteLines(content)).toEqual([
      "Sync with Alex on nav",
      "Review Q4 notes",
      "Follow up with Elena",
    ]);
  });
});
