export type LightThemeId = "monochrome" | "daylight";
export type DarkThemeId = "graphite" | "midnight";
export type ThemeId = LightThemeId | DarkThemeId;
export type ThemeMode = "light" | "dark";

export interface ThemeSwatch {
  background: string;
  primary: string;
  border: string;
}

export interface ThemeOption<
  TId extends ThemeId = ThemeId,
  TMode extends ThemeMode = ThemeMode,
> {
  id: TId;
  label: string;
  mode: TMode;
  swatch: ThemeSwatch;
}

export interface ThemeState {
  theme: ThemeId;
  preferredLight: LightThemeId;
  preferredDark: DarkThemeId;
}

export const DEFAULT_LIGHT_THEME: LightThemeId = "monochrome";
export const DEFAULT_DARK_THEME: DarkThemeId = "graphite";
export const DEFAULT_THEME: ThemeId = DEFAULT_LIGHT_THEME;

export const THEME_STORAGE_KEY = "theme";
export const PREFERRED_LIGHT_THEME_STORAGE_KEY = "theme:preferred-light";
export const PREFERRED_DARK_THEME_STORAGE_KEY = "theme:preferred-dark";

export const LIGHT_THEMES: readonly ThemeOption<LightThemeId, "light">[] = [
  {
    id: "monochrome",
    label: "Monochrome",
    mode: "light",
    swatch: {
      background: "oklch(1 0 0)",
      primary: "oklch(0.205 0 0)",
      border: "oklch(0.895 0 0)",
    },
  },
  {
    id: "daylight",
    label: "Daylight",
    mode: "light",
    swatch: {
      background: "#f8fafb",
      primary: "oklch(0.46 0.175 253)",
      border: "oklch(0.905 0.014 248)",
    },
  },
];

export const DARK_THEMES: readonly ThemeOption<DarkThemeId, "dark">[] = [
  {
    id: "graphite",
    label: "Graphite",
    mode: "dark",
    swatch: {
      background: "oklch(0.145 0 0)",
      primary: "oklch(0.96 0 0)",
      border: "oklch(0.305 0 0)",
    },
  },
  {
    id: "midnight",
    label: "Midnight",
    mode: "dark",
    swatch: {
      background: "oklch(0.18 0.035 255)",
      primary: "oklch(0.65 0.15 250)",
      border: "oklch(0.35 0.05 255)",
    },
  },
];

export const ALL_THEMES: readonly ThemeOption[] = [
  ...LIGHT_THEMES,
  ...DARK_THEMES,
];

const LIGHT_THEME_IDS: ReadonlySet<string> = new Set(
  LIGHT_THEMES.map((t) => t.id)
);
const DARK_THEME_IDS: ReadonlySet<string> = new Set(
  DARK_THEMES.map((t) => t.id)
);

// Preserve returning users on the original blue themes after introducing neutral defaults.
const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  light: "daylight",
  dark: "midnight",
};

export const DEFAULT_THEME_STATE: ThemeState = {
  theme: DEFAULT_THEME,
  preferredLight: DEFAULT_LIGHT_THEME,
  preferredDark: DEFAULT_DARK_THEME,
};

export function isLightTheme(value: unknown): value is LightThemeId {
  return typeof value === "string" && LIGHT_THEME_IDS.has(value);
}

export function isDarkTheme(value: unknown): value is DarkThemeId {
  return typeof value === "string" && DARK_THEME_IDS.has(value);
}

export function isThemeId(value: unknown): value is ThemeId {
  return isLightTheme(value) || isDarkTheme(value);
}

export function getThemeMode(theme: ThemeId): ThemeMode {
  return isDarkTheme(theme) ? "dark" : "light";
}

export function getCounterpartTheme(state: ThemeState): ThemeId {
  return isDarkTheme(state.theme) ? state.preferredLight : state.preferredDark;
}

export function resolveThemeId(raw: string | null | undefined): ThemeId {
  if (raw && Object.hasOwn(LEGACY_THEME_MAP, raw)) {
    return LEGACY_THEME_MAP[raw];
  }
  if (isThemeId(raw)) {
    return raw;
  }
  return DEFAULT_THEME;
}

export function resolveThemeState(
  storage: Pick<Storage, "getItem">
): ThemeState {
  const rawTheme = storage.getItem(THEME_STORAGE_KEY);
  const isLegacy = rawTheme !== null && Object.hasOwn(LEGACY_THEME_MAP, rawTheme);
  const theme = resolveThemeId(rawTheme);

  const rawPreferredLight = storage.getItem(PREFERRED_LIGHT_THEME_STORAGE_KEY);
  const preferredLight: LightThemeId = isLightTheme(theme)
    ? theme
    : isLightTheme(rawPreferredLight)
      ? rawPreferredLight
      : isLegacy
        ? "daylight"
        : DEFAULT_LIGHT_THEME;

  const rawPreferredDark = storage.getItem(PREFERRED_DARK_THEME_STORAGE_KEY);
  const preferredDark: DarkThemeId = isDarkTheme(theme)
    ? theme
    : isDarkTheme(rawPreferredDark)
      ? rawPreferredDark
      : isLegacy
        ? "midnight"
        : DEFAULT_DARK_THEME;

  return {
    theme,
    preferredLight,
    preferredDark,
  };
}

export function applyThemeSelection(
  current: ThemeState,
  newTheme: ThemeId
): ThemeState {
  return {
    theme: newTheme,
    preferredLight: isLightTheme(newTheme) ? newTheme : current.preferredLight,
    preferredDark: isDarkTheme(newTheme) ? newTheme : current.preferredDark,
  };
}

export function getThemeInitScript(): string {
  const themeMap: Record<string, ThemeId> = {
    ...LEGACY_THEME_MAP,
    ...Object.fromEntries(ALL_THEMES.map((t) => [t.id, t.id])),
  };
  const darkIds = DARK_THEMES.map((t) => t.id);

  return `(function() {
  try {
    var map = ${JSON.stringify(themeMap)};
    var raw = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var theme = (raw && Object.prototype.hasOwnProperty.call(map, raw)) ? map[raw] : ${JSON.stringify(DEFAULT_THEME)};
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', ${JSON.stringify(darkIds)}.indexOf(theme) !== -1);
  } catch (e) {}
})();`;
}
