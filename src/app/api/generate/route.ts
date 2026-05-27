import { NextResponse } from "next/server";
import { CaptionStatus } from "@prisma/client";
import { requireUserId } from "@/lib/auth";
import { isAllowedCount, jsonError, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { generateCaptionTexts } from "@/lib/openai/generateCaptions";

type GenerateRequest = {
  topic?: string;
  count?: number;
};

export async function POST(request: Request) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const body = await readJson<GenerateRequest>(request);
    const count = Number(body.count);

    if (!isAllowedCount(count)) {
      return jsonError("Caption count must be one of 1, 3, 5, or 10", 400);
    }

    const profile = await prisma.practiceProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return jsonError("Complete your practice profile before generating captions", 409);
    }

    if (!profile.voiceSample.trim()) {
      return jsonError("Add a voice sample before generating captions", 409);
    }

    const notes = await prisma.knowledgeBankNote.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const captionTexts = await generateCaptionTexts({
      profile,
      notes,
      topic: body.topic?.trim(),
      count,
    });

    const drafts = await prisma.$transaction(
      captionTexts.map((text) =>
        prisma.captionDraft.create({
          data: {
            userId,
            text,
            status: CaptionStatus.DRAFT,
          },
        }),
      ),
    );

    return NextResponse.json({ drafts }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to generate captions", 500);
  }
}
