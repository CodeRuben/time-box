import { NextResponse } from "next/server";
import { requireFeatureUser } from "@/lib/auth-session";
import { isDateKey } from "@/lib/date-key";
import { prisma } from "@/lib/prisma";
import {
  EMPTY_CALENDAR_DAY_SUMMARY,
  getWorkoutDotTypesFromSummary,
  hydrateWorkoutDayData,
  summarizeWorkoutDayData,
  type CalendarDaySummary,
  type WorkoutDotType,
} from "@/lib/workout-day-data";

function extractDaySummary(value: string): CalendarDaySummary {
  try {
    const hydrated = hydrateWorkoutDayData(JSON.parse(value));
    if (!hydrated || hydrated.workouts.length === 0) {
      return EMPTY_CALENDAR_DAY_SUMMARY;
    }

    return summarizeWorkoutDayData(hydrated);
  } catch (error) {
    console.error("Failed to parse workout summary data:", error);
    return EMPTY_CALENDAR_DAY_SUMMARY;
  }
}

export async function GET(request: Request) {
  const access = await requireFeatureUser("workouts", "Workouts are disabled");
  if (access.response) {
    return access.response;
  }

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!start || !end || !isDateKey(start) || !isDateKey(end)) {
    return NextResponse.json(
      { error: "Valid start and end dates are required" },
      { status: 400 },
    );
  }

  const workoutDays = await prisma.workoutDay.findMany({
    where: {
      userId: access.userId,
      date: {
        gte: start,
        lte: end,
      },
    },
    select: {
      date: true,
      data: true,
    },
  });

  const days: Record<string, CalendarDaySummary> = {};
  const summary: Record<string, WorkoutDotType[]> = {};

  for (const workoutDay of workoutDays) {
    const day = extractDaySummary(workoutDay.data);
    days[workoutDay.date] = day;
    summary[workoutDay.date] = getWorkoutDotTypesFromSummary(day);
  }

  return NextResponse.json({ summary, days });
}
