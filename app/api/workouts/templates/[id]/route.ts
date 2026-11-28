import { NextResponse } from "next/server";
import { requireFeatureUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { toWorkoutTemplateDto } from "@/lib/workout-templates/dto";
import { parsePatchBody } from "@/lib/workout-templates/validation";

interface WorkoutTemplateRouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(
  request: Request,
  { params }: WorkoutTemplateRouteContext,
) {
  const access = await requireFeatureUser("workouts", "Workouts are disabled");
  if (access.response) {
    return access.response;
  }

  const { id } = await params;

  const existing = await prisma.workoutTemplate.findFirst({
    where: {
      id,
      userId: access.userId,
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const patch = parsePatchBody(raw);
  if (!patch.ok) {
    return NextResponse.json({ error: patch.message }, { status: 400 });
  }

  let row;
  try {
    row = await prisma.workoutTemplate.update({
      where: { id: existing.id },
      data: {
        ...(patch.value.name !== undefined ? { name: patch.value.name } : {}),
        ...(patch.value.type !== undefined ? { type: patch.value.type } : {}),
        ...(patch.value.exercises !== undefined
          ? { exercises: JSON.stringify(patch.value.exercises) }
          : {}),
      },
    });
  } catch (error) {
    if (isPrismaNotFoundError(error)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    throw error;
  }

  try {
    return NextResponse.json({ data: toWorkoutTemplateDto(row) });
  } catch (error) {
    console.error("Failed to map updated workout template:", error);
    return NextResponse.json(
      { error: "Failed to map workout template" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: WorkoutTemplateRouteContext,
) {
  const access = await requireFeatureUser("workouts", "Workouts are disabled");
  if (access.response) {
    return access.response;
  }

  const { id } = await params;

  const { count } = await prisma.workoutTemplate.deleteMany({
    where: {
      id,
      userId: access.userId,
    },
  });

  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ data: { id } });
}

function isPrismaNotFoundError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2025"
  );
}
