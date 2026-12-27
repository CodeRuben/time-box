"use client";

import { useMemo } from "react";
import { format, isSameDay, isSameMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  formatWorkoutDateKey,
  type CalendarDaySummary,
} from "@/lib/use-workout-storage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WEEKDAY_LABELS } from "../constants";
import { CalendarDayCell } from "./calendar-day-cell";
import { WorkoutTypeLegend } from "./workout-type-legend";

const MONTH_YEAR_SELECT_CLASS =
  "h-8 cursor-pointer border-transparent bg-transparent px-1.5 text-base font-semibold text-foreground shadow-none hover:bg-transparent focus:ring-0 dark:bg-transparent dark:hover:bg-transparent sm:h-9 sm:px-2 sm:text-xl [&_svg:not([class*='text-'])]:text-foreground";

interface WorkoutCalendarProps {
  calendarDays: Date[];
  calendarMonth: Date;
  selectedDate: Date;
  today: Date;
  onSelectDate: (day: Date) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onGoToToday: () => void;
  onChangeMonth: (monthIndex: number) => void;
  onChangeYear: (year: number) => void;
  getDaySummaryForDate: (day: Date) => CalendarDaySummary;
}

function getYearOptions(todayYear: number, activeYear: number): number[] {
  const minYear = Math.min(todayYear - 5, activeYear - 1);
  const maxYear = Math.max(todayYear + 2, activeYear + 1);
  const years: number[] = [];
  for (let year = minYear; year <= maxYear; year++) {
    years.push(year);
  }
  return years;
}

function getMonthOptions(): Array<{ value: string; label: string }> {
  return Array.from({ length: 12 }, (_, index) => ({
    value: String(index),
    label: format(new Date(2026, index, 1), "MMMM"),
  }));
}

export function WorkoutCalendar({
  calendarDays,
  calendarMonth,
  selectedDate,
  today,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
  onGoToToday,
  onChangeMonth,
  onChangeYear,
  getDaySummaryForDate,
}: WorkoutCalendarProps) {
  const yearOptions = useMemo(
    () => getYearOptions(today.getFullYear(), calendarMonth.getFullYear()),
    [today, calendarMonth],
  );
  const monthOptions = useMemo(() => getMonthOptions(), []);

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
      <CardHeader className="flex items-center gap-0 border-b border-border px-3 py-3 !pb-3 sm:px-6 sm:py-3.5 sm:!pb-3.5">
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
            <Select
              value={String(calendarMonth.getMonth())}
              onValueChange={(value) => onChangeMonth(Number(value))}
            >
              <SelectTrigger
                aria-label="Select month"
                className={MONTH_YEAR_SELECT_CLASS}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={String(calendarMonth.getFullYear())}
              onValueChange={(value) => onChangeYear(Number(value))}
            >
              <SelectTrigger
                aria-label="Select year"
                className={MONTH_YEAR_SELECT_CLASS}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <WorkoutTypeLegend className="hidden gap-3.5 pr-3 md:flex" />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onGoToToday}
              className="hidden h-8 rounded-full px-3 text-xs font-medium transition-transform ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:inline-flex"
            >
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onPreviousMonth}
              aria-label="Previous month"
              className="size-8 rounded-full transition-transform ease-out active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onNextMonth}
              aria-label="Next month"
              className="size-8 rounded-full transition-transform ease-out active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-2 py-3 sm:p-5">
        <div className="mb-1 grid grid-cols-7 gap-1 sm:mb-2 sm:gap-2.5">
          {WEEKDAY_LABELS.map((weekday) => (
            <div
              key={weekday}
              className="py-1 text-center text-xs font-medium text-muted-foreground sm:px-1 sm:text-left"
            >
              {weekday}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2.5">
          {calendarDays.map((day) => (
            <CalendarDayCell
              key={formatWorkoutDateKey(day)}
              day={day}
              summary={getDaySummaryForDate(day)}
              outsideMonth={!isSameMonth(day, calendarMonth)}
              isSelected={isSameDay(day, selectedDate)}
              isToday={isSameDay(day, today)}
              onSelectDate={onSelectDate}
            />
          ))}
        </div>

        <WorkoutTypeLegend className="mt-3 border-t border-border/60 pt-3 md:hidden" />
      </CardContent>
    </Card>
  );
}
