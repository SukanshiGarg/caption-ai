import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateDraftRequest = {
  text?: string;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const { id } = await context.params;
    const body = await readJson<UpdateDraftRequest>(request);
    const text = body.text?.trim();

    if (!text) {
      return jsonError("Draft text is required", 400);
    }

    const result = await prisma.captionDraft.updateMany({
      where: { id, userId },
      data: { text },
    });

    if (result.count === 0) {
      return jsonError("Draft not found", 404);
    }

    const draft = await prisma.captionDraft.findFirst({
      where: { id, userId },
    });

    return NextResponse.json({ draft });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to update draft", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const { id } = await context.params;

    const deleted = await prisma.captionDraft.deleteMany({
      where: { id, userId },
    });

    if (deleted.count === 0) {
      return jsonError("Draft not found", 404);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Unable to delete draft", 500);
  }
}
