// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import type { FocusListItem } from "@/lib/focus-list";
import { FocusBoard } from "./focus-board";

function FocusBoardHarness({ initialItems }: { initialItems: FocusListItem[] }) {
  const [items, setItems] = useState<FocusListItem[]>(initialItems);
  return (
    <FocusBoard
      items={items}
      onItemsChange={setItems}
      brainDumpCandidates={[]}
    />
  );
}

const SAMPLE_ITEMS: FocusListItem[] = [
  {
    id: "todo-1",
    source: { type: "custom", label: "Review PR" },
    status: "todo",
    order: 0,
  },
  {
    id: "done-1",
    source: { type: "custom", label: "Ship Release" },
    status: "complete",
    order: 0,
  },
  {
    id: "done-2",
    source: { type: "custom", label: "Update Changelog" },
    status: "complete",
    order: 1,
  },
];

describe("FocusBoard", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows To do items by default without rendering Done items at the bottom", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    expect(
      screen.getByRole("tab", { name: /To do\s*1/i }).getAttribute("aria-selected")
    ).toBe("true");
    expect(
      screen.getByRole("tab", { name: /Done\s*2/i }).getAttribute("aria-selected")
    ).toBe("false");
    expect(screen.getByText("67% done")).toBeTruthy();

    expect(screen.getByText("Review Pr")).toBeTruthy();
    expect(screen.queryByText("Ship Release")).toBeNull();
    expect(screen.queryByText("Update Changelog")).toBeNull();
  });

  it("shows completed items when the Done tab is clicked", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    fireEvent.click(screen.getByRole("tab", { name: /Done\s*2/i }));

    expect(
      screen.getByRole("tab", { name: /Done\s*2/i }).getAttribute("aria-selected")
    ).toBe("true");
    expect(screen.queryByText("Review Pr")).toBeNull();
    expect(screen.getByText("Ship Release")).toBeTruthy();
    expect(screen.getByText("Update Changelog")).toBeTruthy();
  });

  it("adds a new focus item using the inline add field", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    const input = screen.getByPlaceholderText("Add a focus item...");
    fireEvent.change(input, { target: { value: "Write release notes" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByText("Write Release Notes")).toBeTruthy();
    expect(screen.getByRole("tab", { name: /To do\s*2/i })).toBeTruthy();
    expect(screen.getByText("50% done")).toBeTruthy();
  });

  it("shows a just-completed task on Done before its exit animation finishes", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    fireEvent.click(screen.getByRole("button", { name: "Complete Review Pr" }));
    fireEvent.click(screen.getByRole("tab", { name: /Done/i }));

    expect(screen.getByText("Review Pr")).toBeTruthy();
    expect(screen.getByRole("tab", { name: /To do\s*0/i })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Done\s*3/i })).toBeTruthy();
    expect(screen.getByText("100% done")).toBeTruthy();
  });

  it("keeps an unsent focus item when switching tabs", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    fireEvent.change(screen.getByPlaceholderText("Add a focus item..."), {
      target: { value: "Hold this draft" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Done/i }));
    fireEvent.click(screen.getByRole("tab", { name: /To do/i }));

    expect(screen.getByDisplayValue("Hold this draft")).toBeTruthy();
  });

  it("shows a recurring source label once on a done card", () => {
    render(
      <FocusBoardHarness
        initialItems={[
          {
            id: "done-recurring",
            source: {
              type: "recurring_task",
              recurringTaskId: "task",
              occurrenceId: "occ",
              label: "Morning inbox",
            },
            status: "complete",
            order: 0,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("tab", { name: /Done\s*1/i }));

    expect(screen.getAllByText("Recurring task")).toHaveLength(1);
  });

  it("reopens a completed item from the Done tab and updates counts", () => {
    render(<FocusBoardHarness initialItems={SAMPLE_ITEMS} />);

    fireEvent.click(screen.getByRole("tab", { name: /Done\s*2/i }));
    fireEvent.click(screen.getByRole("button", { name: "Undo Ship Release" }));

    expect(screen.getByRole("tab", { name: /To do\s*2/i })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Done\s*1/i })).toBeTruthy();
    expect(screen.getByText("33% done")).toBeTruthy();
    expect(screen.queryByText("Ship Release")).toBeNull();
  });
});
