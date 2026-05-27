import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";

type SchedulePostInput = {
  userId: string;
  captionText: string;
  scheduledFor: Date;
  accountId?: string;
};

type PostizScheduleResponse = {
  id?: string;
  postId?: string;
  post?: { id?: string };
};

export async function scheduleWithPostiz(input: SchedulePostInput) {
  const baseUrl = process.env.POSTIZ_BASE_URL;

  if (!baseUrl) {
    throw new Error("POSTIZ_BASE_URL is not configured");
  }

  const settings = await prisma.settings.findUnique({
    where: { userId: input.userId },
  });

  if (!settings?.postizApiKey) {
    throw new Error("Postiz API key is not configured");
  }

  const apiKey = decryptSecret(settings.postizApiKey);

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content: input.captionText,
      scheduledAt: input.scheduledFor.toISOString(),
      accountId: input.accountId,
    }),
  });

  if (!response.ok) {
    throw new Error(`Postiz scheduling failed with status ${response.status}`);
  }

  const data = (await response.json()) as PostizScheduleResponse;
  const postId = data.id || data.postId || data.post?.id;

  if (!postId) {
    throw new Error("Postiz response did not include a post id");
  }

  return postId;
}
