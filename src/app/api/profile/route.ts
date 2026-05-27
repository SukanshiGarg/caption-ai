import { NextResponse } from "next/server";
import { PracticeTone } from "@prisma/client";
import { requireUserId } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type SaveProfileRequest = {
  practiceName?: string;
  specialty?: string;
  location?: string;
  contentPillars?: string[];
  tone?: PracticeTone;
  voiceSample?: string;
};

function parseTone(value: unknown) {
  if (value === PracticeTone.FRIENDLY || value === PracticeTone.PROFESSIONAL || value === PracticeTone.FUN) {
    return value;
  }

  return null;
}

export async function GET() {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const profile = await prisma.practiceProfile.findUnique({
      where: { userId },
    });

    return NextResponse.json({ profile });
  } catch {
    return jsonError("Unable to load profile", 500);
  }
}

export async function PUT(request: Request) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const body = await readJson<SaveProfileRequest>(request);
    const tone = parseTone(body.tone);

    if (!tone) {
      return jsonError("Tone must be FRIENDLY, PROFESSIONAL, or FUN", 400);
    }

    const practiceName = body.practiceName?.trim();
    const specialty = body.specialty?.trim();
    const location = body.location?.trim();
    const voiceSample = body.voiceSample?.trim();
    const contentPillars = Array.isArray(body.contentPillars)
      ? body.contentPillars.map((pillar) => pillar.trim()).filter(Boolean)
      : [];

    if (!practiceName || !specialty || !location || !voiceSample) {
      return jsonError("Practice name, specialty, location, and voice sample are required", 400);
    }

    const profile = await prisma.practiceProfile.upsert({
      where: { userId },
      create: {
        userId,
        practiceName,
        specialty,
        location,
        contentPillars,
        tone,
        voiceSample,
      },
      update: {
        practiceName,
        specialty,
        location,
        contentPillars,
        tone,
        voiceSample,
      },
    });

    return NextResponse.json({ profile });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to save profile", 500);
  }
}
