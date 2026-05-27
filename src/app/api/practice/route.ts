import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { PracticeTone } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type UpdatePracticeRequest = {
  practiceName?: string;
  specialty?: string;
  location?: string;
  tone?: PracticeTone;
  voiceSample?: string;
  contentPillars?: string[];
};

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.practiceProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Practice profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(profile, { status: 200 });
  } catch (error) {
    console.error("GET /api/practice error:", error);
    return NextResponse.json(
      { error: "Failed to fetch practice profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: UpdatePracticeRequest = await request.json();

    // Validate required fields for creation
    const { practiceName, specialty, location, tone, voiceSample, contentPillars } = body;

    if (!practiceName?.trim()) {
      return NextResponse.json(
        { error: "Practice name is required" },
        { status: 400 }
      );
    }

    if (!specialty?.trim()) {
      return NextResponse.json(
        { error: "Specialty is required" },
        { status: 400 }
      );
    }

    if (!location?.trim()) {
      return NextResponse.json(
        { error: "Location is required" },
        { status: 400 }
      );
    }

    // Validate tone enum
    const validTones = ["FRIENDLY", "PROFESSIONAL", "FUN"];
    if (tone && !validTones.includes(tone)) {
      return NextResponse.json(
        { error: "Invalid tone. Must be FRIENDLY, PROFESSIONAL, or FUN" },
        { status: 400 }
      );
    }

    // Upsert the practice profile
    const profile = await prisma.practiceProfile.upsert({
      where: { userId },
      update: {
        practiceName: practiceName.trim(),
        specialty: specialty.trim(),
        location: location.trim(),
        tone: tone || undefined,
        voiceSample: voiceSample?.trim() || undefined,
        contentPillars: contentPillars || undefined,
      },
      create: {
        userId,
        practiceName: practiceName.trim(),
        specialty: specialty.trim(),
        location: location.trim(),
        tone: (tone as PracticeTone) || "FRIENDLY",
        voiceSample: voiceSample?.trim() || "",
        contentPillars: contentPillars || [],
      },
    });

    return NextResponse.json(profile, { status: 200 });
  } catch (error) {
    console.error("PUT /api/practice error:", error);
    return NextResponse.json(
      { error: "Failed to update practice profile" },
      { status: 500 }
    );
  }
}
