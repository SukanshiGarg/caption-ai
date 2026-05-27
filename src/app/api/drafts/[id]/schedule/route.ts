import { NextResponse } from "next/server";
import { CaptionStatus } from "@prisma/client";
import { requireUserId } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { scheduleWithPostiz } from "@/lib/postiz";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ScheduleDraftRequest = {
  scheduledFor?: string;
  accountId?: string;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const { id } = await context.params;
    const body = await readJson<ScheduleDraftRequest>(request);
    const scheduledFor = body.scheduledFor ? new Date(body.scheduledFor) : null;

    if (!scheduledFor || Number.isNaN(scheduledFor.getTime())) {
      return jsonError("A valid scheduledFor datetime is required", 400);
    }

    if (scheduledFor <= new Date()) {
      return jsonError("Schedule time must be in the future", 400);
    }

    const draft = await prisma.captionDraft.findFirst({
      where: { id, userId, status: CaptionStatus.DRAFT },
    });

    if (!draft) {
      return jsonError("Draft not found or already scheduled", 404);
    }

    const postId = await scheduleWithPostiz({
      userId,
      captionText: draft.text,
      scheduledFor,
      accountId: body.accountId,
    });

    const updatedDraft = await prisma.captionDraft.update({
      where: { id: draft.id },
      data: {
        status: CaptionStatus.SCHEDULED,
        scheduledFor,
        postId,
      },
    });

    return NextResponse.json({ draft: updatedDraft });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to schedule draft", 500);
  }
}
