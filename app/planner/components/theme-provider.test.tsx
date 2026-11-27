import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PREFERRED_DARK_THEME_STORAGE_KEY,
  PREFERRED_LIGHT_THEME_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "@/lib/themes";
import { ThemeProvider, useTheme } from "./theme-provider";

function ThemeProbe() {
  const { theme, mode, preferredLight, preferredDark, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="mode">{mode}</span>
      <span data-testid="preferred-light">{preferredLight}</span>
      <span data-testid="preferred-dark">{preferredDark}</span>
      <button type="button" onClick={() => setTheme("midnight")}>
        Choose Midnight
      </button>
      <input aria-label="Task title" />
    </div>
  );
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    cleanup();
  });

  it("starts a new visitor on monochrome without dark class", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("monochrome");
    expect(document.documentElement.dataset.theme).toBe("monochrome");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("flips monochrome and graphite with the D key", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("graphite");
    expect(document.documentElement.dataset.theme).toBe("graphite");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("graphite");
    expect(localStorage.getItem(PREFERRED_DARK_THEME_STORAGE_KEY)).toBe(
      "graphite"
    );

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("monochrome");
    expect(document.documentElement.dataset.theme).toBe("monochrome");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("monochrome");
    expect(localStorage.getItem(PREFERRED_LIGHT_THEME_STORAGE_KEY)).toBe(
      "monochrome"
    );
  });

  it("updates preferred dark when choosing Midnight and flips with Monochrome on D", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Choose Midnight" }));

    expect(screen.getByTestId("theme").textContent).toBe("midnight");
    expect(document.documentElement.dataset.theme).toBe("midnight");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(PREFERRED_DARK_THEME_STORAGE_KEY)).toBe(
      "midnight"
    );

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("monochrome");
    expect(document.documentElement.dataset.theme).toBe("monochrome");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("midnight");
    expect(document.documentElement.dataset.theme).toBe("midnight");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("ignores D pressed inside an input", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    const input = screen.getByLabelText("Task title");
    fireEvent.keyDown(input, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("monochrome");
    expect(document.documentElement.dataset.theme).toBe("monochrome");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("starts legacy dark visitors on Midnight and flips to Daylight on D", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme").textContent).toBe("midnight");
    expect(document.documentElement.dataset.theme).toBe("midnight");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("daylight");
    expect(document.documentElement.dataset.theme).toBe("daylight");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.keyDown(window, { key: "d" });

    expect(screen.getByTestId("theme").textContent).toBe("midnight");
    expect(document.documentElement.dataset.theme).toBe("midnight");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
