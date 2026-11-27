# Theme controls

Lets a user switch between four named themes (grouped into Light and Dark) from the app chrome and keep the choice across reloads.

## Themes

- **Light:** `Monochrome` (default for new visitors), `Daylight` (cool-blue light theme)
- **Dark:** `Graphite` (default preferred dark for new visitors), `Midnight` (navy dark theme)

## Sub-features

- `theme-picker` opens a popover via button **Change theme** to choose any of the four themes.
- `theme-persist` remembers the active theme in `localStorage` under `theme`, plus preferred counterparts under `theme:preferred-light` and `theme:preferred-dark`.
- `theme-keyboard` flips between the preferred light and preferred dark themes with the `D` key outside text fields.

## How to get to it (user POV)

- On any page with app chrome (planner, workouts, book log, settings), click **Change theme** (sun icon in light mode, moon icon in dark mode). On desktop it sits at the bottom of the left sidebar; on small screens it is in the top-right bar. Auth is not required.
- Pick any theme in the **Light** (`Monochrome`, `Daylight`) or **Dark** (`Graphite`, `Midnight`) section. The popover stays open so themes can be compared; press Escape or click outside to close.
- Reload the page; the chosen theme remains.
- Press `D` while focus is not in an input to flip between the preferred light and preferred dark themes.

## Driving it with cursor-ide-browser

Preconditions:

- Doctor reports healthy `baseUrl`.
- Start at `<baseUrl>/`.

- **Open picker.** Click button **Change theme**. Popover shows Light (`Monochrome`, `Daylight`) and Dark (`Graphite`, `Midnight`) rows with swatches, an active checkmark, a `D` indicator on the inactive preferred counterpart, and footer **Press D to switch**.
- **Switch themes.** Click each theme row. Verify `document.documentElement.dataset.theme` matches (`monochrome`, `daylight`, `graphite`, `midnight`) and `document.documentElement.classList.contains("dark")` is `true` for `graphite`/`midnight` and `false` for `monochrome`/`daylight`.
- **Keyboard flip.** Close the popover and press `D`. Verify the active theme flips between the preferred light and preferred dark themes.
- **Persist.** Reload `<baseUrl>/`. Theme matches the choice before reload.
- **Proof.** Screenshot `artifacts/<RUN_ID>/theme-controls/<theme>.png` across themes.

## Gotchas

- Theme applies `data-theme="<id>"` on `document.documentElement` plus class `dark` for `graphite` and `midnight`; journal pages inherit the same provider.
- Legacy `localStorage.theme` values `"light"` and `"dark"` resolve to `daylight` and `midnight` (with that preferred pair).
- `D` shortcut is ignored while typing in inputs, textareas, selects, or contenteditable fields.
- Initial paint is handled by `getThemeInitScript()` in `app/layout.tsx` to avoid flash.
