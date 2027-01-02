import { format } from "date-fns";
import { NextResponse } from "next/server";
import { requireFeatureUser } from "@/lib/auth-session";
import {
  formatBookDetail,
  isValidationError,
  needsExistingBookForPatch,
  requireOwnedBook,
  requireOwnedBookDetail,
  resolvePatchedBookDates,
  validateBookBody,
} from "@/lib/book-api-helpers";
import { prisma } from "@/lib/prisma";

interface BookRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: BookRouteContext) {
  const access = await requireFeatureUser(
    "reading-journal",
    "Reading journal is disabled"
  );
  if (access.response) {
    return access.response;
  }

  const { id } = await params;
  const owned = await requireOwnedBookDetail(id, access.userId);
  if (owned.response) {
    return owned.response;
  }

  return NextResponse.json({ data: formatBookDetail(owned.book) });
}

export async function PATCH(request: Request, { params }: BookRouteContext) {
  const access = await requireFeatureUser(
    "reading-journal",
    "Reading journal is disabled"
  );
  if (access.response) {
    return access.response;
  }

  const { id } = await params;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = validateBookBody(raw, { requireTitle: false });
  if (isValidationError(result)) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  let startedOn = result.startedOn;
  let finishedOn = result.finishedOn;
  if (needsExistingBookForPatch(result)) {
    const ownedExisting = await requireOwnedBook(id, access.userId);
    if (ownedExisting.response) {
      return ownedExisting.response;
    }
    const today = format(new Date(), "yyyy-MM-dd");
    const resolved = resolvePatchedBookDates(ownedExisting.book, result, today);
    startedOn = resolved.startedOn;
    finishedOn = resolved.finishedOn;
  }

  const { count } = await prisma.book.updateMany({
    where: { id, userId: access.userId },
    data: {
      ...(result.title !== undefined && { title: result.title }),
      ...(result.author !== undefined && { author: result.author }),
      ...(result.coverUrl !== undefined && { coverUrl: result.coverUrl }),
      ...(result.totalPages !== undefined && { totalPages: result.totalPages }),
      ...(result.publishedYear !== undefined && {
        publishedYear: result.publishedYear,
      }),
      ...(result.openLibraryKey !== undefined && {
        openLibraryKey: result.openLibraryKey,
      }),
      ...(result.status !== undefined && { status: result.status }),
      ...(result.rating !== undefined && { rating: result.rating }),
      ...(result.notes !== undefined && { notes: result.notes }),
      ...(startedOn !== undefined && { startedOn }),
      ...(finishedOn !== undefined && { finishedOn }),
    },
  });

  if (count === 0) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const owned = await requireOwnedBookDetail(id, access.userId);
  if (owned.response) {
    return owned.response;
  }

  return NextResponse.json({ data: formatBookDetail(owned.book) });
}

export async function DELETE(_request: Request, { params }: BookRouteContext) {
  const access = await requireFeatureUser(
    "reading-journal",
    "Reading journal is disabled"
  );
  if (access.response) {
    return access.response;
  }

  const { id } = await params;
  const { count } = await prisma.book.deleteMany({
    where: { id, userId: access.userId },
  });

  if (count === 0) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  return NextResponse.json({ data: { id } });
}
