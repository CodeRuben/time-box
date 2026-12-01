import { NextResponse } from "next/server";
import { requireFeatureUser } from "@/lib/auth-session";
import { hydratePinnedNotesData } from "@/lib/pinned-notes";
import { prisma } from "@/lib/prisma";

function parseStoredData(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function GET() {
  const access = await requireFeatureUser("planner", "Planner is disabled");
  if (access.response) {
    return access.response;
  }

  const record = await prisma.plannerPinnedNotes.findUnique({
    where: { userId: access.userId },
  });

  if (!record) {
    return NextResponse.json({ data: null }, { status: 404 });
  }

  const hydrated = hydratePinnedNotesData(parseStoredData(record.data));
  if (!hydrated) {
    return NextResponse.json({ data: null }, { status: 404 });
  }

  return NextResponse.json({ data: hydrated });
}

export async function PUT(request: Request) {
  const access = await requireFeatureUser("planner", "Planner is disabled");
  if (access.response) {
    return access.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid pinned notes payload" },
      { status: 400 }
    );
  }

  const hydrated = hydratePinnedNotesData(
    (body as { data?: unknown }).data
  );

  if (!hydrated) {
    return NextResponse.json(
      { error: "Invalid pinned notes payload" },
      { status: 400 }
    );
  }

  const data = {
    ...hydrated,
    lastSaved: new Date().toISOString(),
  };

  await prisma.plannerPinnedNotes.upsert({
    where: { userId: access.userId },
    update: { data: JSON.stringify(data) },
    create: {
      userId: access.userId,
      data: JSON.stringify(data),
    },
  });

  return NextResponse.json({ data });
}
