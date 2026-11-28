import { NextResponse } from "next/server";
import { requireFeatureUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { toWorkoutTemplateDto } from "@/lib/workout-templates/dto";
import { parseCreateBody } from "@/lib/workout-templates/validation";

export async function GET() {
  const access = await requireFeatureUser("workouts", "Workouts are disabled");
  if (access.response) {
    return access.response;
  }

  const rows = await prisma.workoutTemplate.findMany({
    where: { userId: access.userId },
    orderBy: { updatedAt: "desc" },
  });

  try {
    return NextResponse.json({ data: rows.map(toWorkoutTemplateDto) });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Stored workout template data is invalid" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const access = await requireFeatureUser("workouts", "Workouts are disabled");
  if (access.response) {
    return access.response;
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = parseCreateBody(raw);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 400 });
  }

  const row = await prisma.workoutTemplate.create({
    data: {
      userId: access.userId,
      name: result.value.name,
      type: result.value.type,
      exercises: JSON.stringify(result.value.exercises),
    },
  });

  return NextResponse.json({ data: toWorkoutTemplateDto(row) }, { status: 201 });
}
