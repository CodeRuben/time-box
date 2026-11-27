import { describe, expect, it } from "vitest";
import {
  PREFERRED_DARK_THEME_STORAGE_KEY,
  PREFERRED_LIGHT_THEME_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyThemeSelection,
  getCounterpartTheme,
  getThemeInitScript,
  resolveThemeState,
} from "../themes";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
  };
}

describe("resolveThemeState", () => {
  it("resolves empty storage to monochrome and graphite defaults", () => {
    const storage = createMemoryStorage();
    expect(resolveThemeState(storage)).toEqual({
      theme: "monochrome",
      preferredLight: "monochrome",
      preferredDark: "graphite",
    });
  });

  it("maps legacy light storage to daylight and midnight", () => {
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "light",
    });
    expect(resolveThemeState(storage)).toEqual({
      theme: "daylight",
      preferredLight: "daylight",
      preferredDark: "midnight",
    });
  });

  it("maps legacy dark storage to midnight and daylight", () => {
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "dark",
    });
    expect(resolveThemeState(storage)).toEqual({
      theme: "midnight",
      preferredLight: "daylight",
      preferredDark: "midnight",
    });
  });

  it("preserves an explicit preferred pair", () => {
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "midnight",
      [PREFERRED_LIGHT_THEME_STORAGE_KEY]: "monochrome",
      [PREFERRED_DARK_THEME_STORAGE_KEY]: "midnight",
    });
    expect(resolveThemeState(storage)).toEqual({
      theme: "midnight",
      preferredLight: "monochrome",
      preferredDark: "midnight",
    });
  });

  it("falls back to defaults for unknown stored values", () => {
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "sepia",
      [PREFERRED_LIGHT_THEME_STORAGE_KEY]: "solarized",
      [PREFERRED_DARK_THEME_STORAGE_KEY]: "dracula",
    });
    expect(resolveThemeState(storage)).toEqual({
      theme: "monochrome",
      preferredLight: "monochrome",
      preferredDark: "graphite",
    });
  });

  it("ignores prototype property names in storage", () => {
    const storage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "toString",
    });
    expect(resolveThemeState(storage)).toEqual({
      theme: "monochrome",
      preferredLight: "monochrome",
      preferredDark: "graphite",
    });
  });
});

describe("applyThemeSelection and getCounterpartTheme", () => {
  it("updates only the matching preferred theme and preserves the counterpart", () => {
    const start = {
      theme: "monochrome" as const,
      preferredLight: "monochrome" as const,
      preferredDark: "graphite" as const,
    };
    const afterMidnight = applyThemeSelection(start, "midnight");
    expect(afterMidnight).toEqual({
      theme: "midnight",
      preferredLight: "monochrome",
      preferredDark: "midnight",
    });
    expect(getCounterpartTheme(afterMidnight)).toBe("monochrome");

    const afterDaylight = applyThemeSelection(afterMidnight, "daylight");
    expect(afterDaylight).toEqual({
      theme: "daylight",
      preferredLight: "daylight",
      preferredDark: "midnight",
    });
    expect(getCounterpartTheme(afterDaylight)).toBe("midnight");
  });
});

describe("getThemeInitScript", () => {
  it("generates a script referencing all themes and legacy aliases", () => {
    const script = getThemeInitScript();
    expect(script).toContain('"light":"daylight"');
    expect(script).toContain('"dark":"midnight"');
    expect(script).toContain('"monochrome":"monochrome"');
    expect(script).toContain('"graphite":"graphite"');
    expect(script).toContain('["graphite","midnight"]');
  });
});
