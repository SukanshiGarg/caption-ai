import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const { id } = await context.params;

    const deleted = await prisma.knowledgeBankNote.deleteMany({
      where: { id, userId },
    });

    if (deleted.count === 0) {
      return jsonError("Note not found", 404);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Unable to delete note", 500);
  }
}
