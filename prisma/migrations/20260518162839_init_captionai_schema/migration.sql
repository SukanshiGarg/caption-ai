-- CreateEnum
CREATE TYPE "PracticeTone" AS ENUM ('FRIENDLY', 'PROFESSIONAL', 'FUN');

-- CreateEnum
CREATE TYPE "CaptionStatus" AS ENUM ('DRAFT', 'SCHEDULED');

-- CreateTable
CREATE TABLE "PracticeProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "practiceName" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "contentPillars" TEXT[],
    "tone" "PracticeTone" NOT NULL DEFAULT 'FRIENDLY',
    "voiceSample" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeBankNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeBankNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaptionDraft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "status" "CaptionStatus" NOT NULL DEFAULT 'DRAFT',
    "scheduledFor" TIMESTAMP(3),
    "postId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CaptionDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "postizApiKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PracticeProfile_userId_key" ON "PracticeProfile"("userId");

-- CreateIndex
CREATE INDEX "PracticeProfile_userId_idx" ON "PracticeProfile"("userId");

-- CreateIndex
CREATE INDEX "KnowledgeBankNote_userId_createdAt_idx" ON "KnowledgeBankNote"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CaptionDraft_userId_status_createdAt_idx" ON "CaptionDraft"("userId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Settings_userId_key" ON "Settings"("userId");

-- CreateIndex
CREATE INDEX "Settings_userId_idx" ON "Settings"("userId");
