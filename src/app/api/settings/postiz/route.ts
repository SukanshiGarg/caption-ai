import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { jsonError, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type SavePostizSettingsRequest = {
  postizApiKey?: string;
};

export async function GET() {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const settings = await prisma.settings.findUnique({
      where: { userId },
      select: { id: true, userId: true, postizApiKey: true, updatedAt: true },
    });

    return NextResponse.json({
      settings: settings
        ? {
            id: settings.id,
            userId: settings.userId,
            hasPostizApiKey: Boolean(settings.postizApiKey),
            updatedAt: settings.updatedAt,
          }
        : null,
    });
  } catch {
    return jsonError("Unable to load settings", 500);
  }
}

export async function PUT(request: Request) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const body = await readJson<SavePostizSettingsRequest>(request);
    const postizApiKey = body.postizApiKey?.trim();

    if (!postizApiKey) {
      return jsonError("Postiz API key is required", 400);
    }

    const settings = await prisma.settings.upsert({
      where: { userId },
      create: {
        userId,
        postizApiKey: encryptSecret(postizApiKey),
      },
      update: {
        postizApiKey: encryptSecret(postizApiKey),
      },
      select: {
        id: true,
        userId: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      settings: {
        ...settings,
        hasPostizApiKey: true,
      },
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to save settings", 500);
  }
}
