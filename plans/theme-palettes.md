# 4-Theme Support + Theme Picker Popover

Handoff plan for adding two neutral themes and replacing the light/dark toggle. Decisions below are settled. Do not reopen them unless the user asks.

## Goal

Support four themes, grouped into Light and Dark:

| Group | Theme | Status | Notes |
| --- | --- | --- | --- |
| Light | Monochrome | New | Default for brand-new visitors |
| Light | Daylight | Existing | Current cool-blue light theme |
| Dark | Graphite | New | Deep Carbon (Option C). Default preferred dark for brand-new visitors |
| Dark | Midnight | Existing | Current navy dark theme |

## Settled behavior

- Replace the click-to-toggle `ThemeToggle` in the desktop left rail and the mobile header with one Sun/Moon button that opens a shadcn `Popover`.
- Picking a light theme activates it immediately and saves it as the preferred light theme. Picking a dark theme does the same for dark.
- `D` (outside inputs, textareas, selects, and contenteditable) flips between the preferred light theme and the preferred dark theme.
- Persistence is `localStorage` only. No database sync, no `/settings` theme section, no System/Auto mode.
- Existing stored `"light"` / `"dark"` values resolve to `"daylight"` / `"midnight"`, and those become the preferred pair, so returning users keep their current look.
- `--primary`, focus rings, and chrome on Monochrome and Graphite are achromatic. Semantic colors stay colored: `--destructive`, green completion checks, category badges.

## Already done

Build on these. Do not redo them.

- `lib/themes.ts` exists. It has theme ids, swatch metadata (`LIGHT_THEMES`, `DARK_THEMES`, `ALL_THEMES`), storage keys (`theme`, `theme:preferred-light`, `theme:preferred-dark`), `resolveThemeId`, `resolveThemeState`, and `getThemeInitScript()`.
- `app/globals.css` maps `--color-rail-active`, `--color-rail-active-foreground`, and `--color-rail-hover` inside `@theme inline`. The `:root` and `.dark` token blocks are still the old two-theme palettes.
- `app/layout.tsx` imports `getThemeInitScript` from `@/lib/themes`. The inline boot script still reads `localStorage` as `"light"` / `"dark"` and only toggles `.dark`. The import is currently unused until Step 2.
- `app/components/app-nav-chrome.tsx` rail styles use `bg-rail-active text-rail-active-foreground` and `hover:bg-rail-hover`. The old `sky-500` classes are gone.
- `app/settings/settings-ui.tsx` `SettingsSwitch` thumb uses `bg-primary-foreground` when checked, and `bg-card dark:bg-foreground` when unchecked, so Graphite's light primary track stays readable.

`--rail-*` tokens are not defined yet, so the rail utilities have nothing to resolve until Step 1 lands.

## Step 1 — Palettes in `app/globals.css`

Keep `@custom-variant dark (&:is(.dark *));` so existing `dark:*` utilities apply to both Graphite and Midnight.

Replace the current `:root` and `.dark` blocks with four theme blocks. Daylight and Midnight must keep their current token values verbatim, plus the new rail tokens.

### `:root, [data-theme="monochrome"]`

New default light theme.

```css
:root,
[data-theme="monochrome"] {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.18 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.18 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.18 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.955 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.968 0 0);
  --muted-foreground: oklch(0.51 0 0);
  --accent: oklch(0.94 0 0);
  --accent-foreground: oklch(0.18 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.895 0 0);
  --input: oklch(0.895 0 0);
  --ring: oklch(0.51 0 0);
  --chart-1: oklch(0.5 0.2 250);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --sidebar: oklch(0.968 0 0);
  --sidebar-foreground: oklch(0.18 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.94 0 0);
  --sidebar-accent-foreground: oklch(0.18 0 0);
  --sidebar-border: oklch(0.895 0 0);
  --sidebar-ring: oklch(0.51 0 0);
  --rail-active: var(--background);
  --rail-active-foreground: var(--foreground);
  --rail-hover: color-mix(in oklch, var(--background) 80%, transparent);
}
```

### `[data-theme="daylight"]`

Copy every current `:root` token value as it exists today, then add:

```css
--rail-active: var(--background);
--rail-active-foreground: var(--foreground);
--rail-hover: color-mix(in oklch, var(--background) 80%, transparent);
```

### `.dark, .dark[data-theme="graphite"]`

New default dark theme. Deep Carbon (Option C).

```css
.dark,
.dark[data-theme="graphite"] {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.96 0 0);
  --card: oklch(0.19 0 0);
  --card-foreground: oklch(0.96 0 0);
  --popover: oklch(0.19 0 0);
  --popover-foreground: oklch(0.96 0 0);
  --primary: oklch(0.96 0 0);
  --primary-foreground: oklch(0.145 0 0);
  --secondary: oklch(0.26 0 0);
  --secondary-foreground: oklch(0.94 0 0);
  --muted: oklch(0.22 0 0);
  --muted-foreground: oklch(0.68 0 0);
  --accent: oklch(0.285 0 0);
  --accent-foreground: oklch(0.96 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.305 0 0);
  --input: oklch(0.265 0 0);
  --ring: oklch(0.62 0 0);
  --chart-1: oklch(0.55 0.2 250);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.17 0 0);
  --sidebar-foreground: oklch(0.96 0 0);
  --sidebar-primary: oklch(0.96 0 0);
  --sidebar-primary-foreground: oklch(0.145 0 0);
  --sidebar-accent: oklch(0.26 0 0);
  --sidebar-accent-foreground: oklch(0.96 0 0);
  --sidebar-border: oklch(0.305 0 0);
  --sidebar-ring: oklch(0.62 0 0);
  --rail-active: oklch(0.305 0 0);
  --rail-active-foreground: oklch(0.97 0 0);
  --rail-hover: oklch(0.26 0 0);
}
```

Putting Graphite on bare `.dark` means a missing `data-theme` still paints the new default dark theme.

### `.dark[data-theme="midnight"]`

Copy every current `.dark` token value as it exists today, then add:

```css
--rail-active: oklch(0.685 0.169 237.323 / 30%);
--rail-active-foreground: oklch(0.901 0.058 230.902);
--rail-hover: oklch(0.685 0.169 237.323 / 15%);
```

Those rail values match the old `sky-500/30`, `sky-200`, and `sky-500/15` highlight.

## Step 2 — Boot script in `app/layout.tsx`

Replace the inline `<head>` script body with the helper already imported:

```tsx
<script
  dangerouslySetInnerHTML={{
    __html: getThemeInitScript(),
  }}
/>
```

`getThemeInitScript()` sets `document.documentElement.dataset.theme` and toggles `.dark` for `graphite` and `midnight`. It maps legacy `"light"` to `daylight` and `"dark"` to `midnight`.

## Step 3 — `app/planner/components/theme-provider.tsx`

Drive state from `lib/themes.ts`.

Context shape:

```ts
interface ThemeContextType {
  theme: ThemeId;
  mode: ThemeMode;
  preferredLight: LightThemeId;
  preferredDark: DarkThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
}
```

`useSyncExternalStore` must return a referentially stable `ThemeState`. Cache the snapshot at module scope and replace it only when `theme`, `preferredLight`, or `preferredDark` actually change. The server snapshot is `DEFAULT_THEME_STATE`.

`applyThemeToDocument(theme)`:

- Sets `document.documentElement.dataset.theme`.
- Toggles `.dark` when `getThemeMode(theme) === "dark"`.

Also run that from a `useEffect` on the current theme so cross-tab `storage` events update the DOM.

`setTheme(newTheme)`:

- Writes `theme` in `localStorage`.
- If the theme is light, writes `theme:preferred-light`.
- If the theme is dark, writes `theme:preferred-dark`.
- Applies the theme to the document and dispatches the existing `themechange` event.

`toggleTheme()` switches to `preferredDark` when the current mode is light, and to `preferredLight` when the current mode is dark.

Keep the existing `D` listener. Ignore `defaultPrevented`, key repeat, modifier keys, and typeable targets.

## Step 4 — Popover control

### `app/planner/components/theme-toggle.tsx`

Use the same `Popover` pattern as `AccountHeaderControl` in `app/components/app-nav-chrome.tsx`.

```ts
type ThemeToggleProps = {
  className?: string;
  variant?: "outline" | "ghost";
  popoverSide?: ComponentProps<typeof PopoverContent>["side"];
  popoverAlign?: ComponentProps<typeof PopoverContent>["align"];
};
```

Defaults: `variant = "outline"`, `popoverSide = "bottom"`, `popoverAlign = "end"`.

Trigger:

- Icon button, `aria-label="Change theme"`.
- Animated Sun when `mode === "light"`, Moon when `mode === "dark"`.
- Keep the current press scale and `motion-reduce` classes.

Popover (`modal={false}`, `sideOffset={6}`, about `w-56`):

- Light section from `LIGHT_THEMES`, then Dark section from `DARK_THEMES`.
- Each row is its own small component. It shows the two-part swatch (`background` + `primary`, bordered by `swatch.border`), the label, a check when that theme is active, and a `D` mark when that row is the inactive preferred counterpart.
- `aria-pressed` on the active row. Clicking calls `setTheme`. Leave the popover open so themes can be compared; Escape and outside click close it.
- Footer: `Press D to switch`.

### `app/components/app-shell.tsx`

Desktop rail:

```tsx
<ThemeToggle
  variant="ghost"
  className={RAIL_TOOL_BUTTON_CLASS}
  popoverSide="right"
  popoverAlign="start"
/>
```

Mobile header keeps `<ThemeToggle />`, which uses the bottom/end defaults.

## Step 5 — Tests and docs

### `lib/__tests__/themes.test.ts`

- Empty storage resolves to `{ theme: "monochrome", preferredLight: "monochrome", preferredDark: "graphite" }`.
- Stored `"light"` resolves to `{ theme: "daylight", preferredLight: "daylight", preferredDark: "midnight" }`.
- Stored `"dark"` resolves to `{ theme: "midnight", preferredLight: "daylight", preferredDark: "midnight" }`.
- An explicit preferred pair is kept. Example: active `midnight` plus preferred light `monochrome`.
- Unknown values fall back to the defaults.

### `app/planner/components/theme-provider.test.tsx`

Reset `localStorage` and `document.documentElement` before each test.

- A new visitor starts on `data-theme="monochrome"` without `.dark`.
- `D` flips `monochrome` and `graphite`, including `data-theme`, `.dark`, and `localStorage`.
- Choosing Midnight sets `data-theme="midnight"`, adds `.dark`, updates `theme:preferred-dark`, and the next `D` flips Midnight and Monochrome.
- `D` inside an input does nothing.
- Legacy `localStorage.theme = "dark"` starts on Midnight, and `D` flips to Daylight.

### `.cursor/skills/verify-time-box/features/theme-controls.md`

Document the `Change theme` button, the four named themes, `data-theme` plus `.dark`, and `D` flipping the preferred pair.

## Verification

1. `pnpm test`
2. `pnpm lint`
3. `pnpm build`
4. Visually check Planner, Reading Journal, Workouts, and Settings in all four themes. Pay attention to the desktop rail active pill and the Settings switch in Graphite.
5. Ask whether to bump `package.json` (currently `0.33.1`). This is a minor feature. Do not bump unless the user asks.

## Out of scope

- System / `prefers-color-scheme` mode
- Saving the theme on the user record
- A theme section on `/settings`
- Recoloring semantic greens, reds, or category badges on the neutral themes
