"use client";

import type { ComponentProps } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DARK_THEMES,
  LIGHT_THEMES,
  getCounterpartTheme,
  type ThemeId,
  type ThemeOption,
} from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useTheme } from "./theme-provider";

const THEME_ICON_CLASS =
  "absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 transition-[opacity,filter,scale] duration-100 ease-out will-change-[opacity,filter,scale] motion-reduce:transition-none motion-reduce:blur-none";

type ThemeToggleProps = {
  className?: string;
  variant?: "outline" | "ghost";
  popoverSide?: ComponentProps<typeof PopoverContent>["side"];
  popoverAlign?: ComponentProps<typeof PopoverContent>["align"];
};

type ThemeOptionRowProps = {
  option: ThemeOption;
  isActive: boolean;
  isCounterpart: boolean;
  onSelect: (id: ThemeId) => void;
};

function ThemeOptionRow({
  option,
  isActive,
  isCounterpart,
  onSelect,
}: ThemeOptionRowProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={() => onSelect(option.id)}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
        isActive
          ? "bg-accent font-medium text-accent-foreground"
          : "text-foreground hover:bg-accent/60"
      )}
    >
      <span
        aria-hidden
        className="relative inline-flex size-4 shrink-0 overflow-hidden rounded-full border"
        style={{
          backgroundColor: option.swatch.background,
          borderColor: option.swatch.border,
        }}
      >
        <span
          className="ml-auto h-full w-1/2"
          style={{ backgroundColor: option.swatch.primary }}
        />
      </span>
      <span className="flex-1 truncate">{option.label}</span>
      {isActive ? (
        <Check className="size-4 shrink-0 text-foreground" aria-hidden />
      ) : isCounterpart ? (
        <kbd
          className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground"
          title="Press D to switch to this theme"
        >
          D
        </kbd>
      ) : null}
    </button>
  );
}

type ThemeOptionGroupProps = {
  label: string;
  options: readonly ThemeOption[];
  activeTheme: ThemeId;
  counterpartTheme: ThemeId;
  onSelect: (id: ThemeId) => void;
};

function ThemeOptionGroup({
  label,
  options,
  activeTheme,
  counterpartTheme,
  onSelect,
}: ThemeOptionGroupProps) {
  return (
    <div>
      <p className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="space-y-0.5">
        {options.map((option) => (
          <ThemeOptionRow
            key={option.id}
            option={option}
            isActive={activeTheme === option.id}
            isCounterpart={counterpartTheme === option.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

export function ThemeToggle({
  className,
  variant = "outline",
  popoverSide = "bottom",
  popoverAlign = "end",
}: ThemeToggleProps) {
  const { theme, mode, preferredLight, preferredDark, setTheme } = useTheme();
  const counterpartTheme = getCounterpartTheme({
    theme,
    preferredLight,
    preferredDark,
  });

  return (
    <Popover modal={false}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          size="icon"
          className={cn(
            "h-9 w-9 active:scale-[0.97] transition-transform ease-out will-change-transform motion-reduce:transition-none motion-reduce:active:scale-100",
            className
          )}
          aria-label="Change theme"
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <Sun
              aria-hidden
              className={cn(
                THEME_ICON_CLASS,
                mode === "light"
                  ? "scale-100 opacity-100 blur-none"
                  : "scale-0 opacity-0 blur-[2px]"
              )}
            />
            <Moon
              aria-hidden
              className={cn(
                THEME_ICON_CLASS,
                mode === "dark"
                  ? "scale-100 opacity-100 blur-none"
                  : "scale-0 opacity-0 blur-[2px]"
              )}
            />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={popoverAlign}
        side={popoverSide}
        sideOffset={6}
        className="w-56 p-2"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="space-y-2">
          <ThemeOptionGroup
            label="Light"
            options={LIGHT_THEMES}
            activeTheme={theme}
            counterpartTheme={counterpartTheme}
            onSelect={setTheme}
          />
          <ThemeOptionGroup
            label="Dark"
            options={DARK_THEMES}
            activeTheme={theme}
            counterpartTheme={counterpartTheme}
            onSelect={setTheme}
          />
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border px-2 pt-2 text-xs text-muted-foreground">
          <span>Press D to switch</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
