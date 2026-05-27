import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type CreateNoteRequest = {
  content?: string;
};

export async function GET() {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const notes = await prisma.knowledgeBankNote.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ notes });
  } catch {
    return jsonError("Unable to load knowledge bank notes", 500);
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireUserId();
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    const body = await readJson<CreateNoteRequest>(request);
    const content = body.content?.trim();

    if (!content) {
      return jsonError("Note content is required", 400);
    }

    const note = await prisma.knowledgeBankNote.create({
      data: { userId, content },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to save note", 500);
  }
}
