import OpenAI from "openai";
import type { KnowledgeBankNote, PracticeProfile } from "@prisma/client";
import { CAPTION_SYSTEM_PROMPT, buildCaptionUserPrompt } from "./captionPrompt";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type GenerateCaptionInput = {
  profile: PracticeProfile;
  notes: KnowledgeBankNote[];
  topic?: string;
  count: number;
};

export async function generateCaptionTexts(input: GenerateCaptionInput) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.75,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: CAPTION_SYSTEM_PROMPT },
      { role: "user", content: buildCaptionUserPrompt(input) },
    ],
  });

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI returned an empty response");
  }

  const parsed = JSON.parse(content) as { captions?: unknown };

  if (!Array.isArray(parsed.captions)) {
    throw new Error("OpenAI response did not include a captions array");
  }

  const captions = parsed.captions
    .map((caption) => String(caption).trim())
    .filter(Boolean)
    .slice(0, input.count);

  if (captions.length !== input.count) {
    throw new Error("OpenAI returned an unexpected number of captions");
  }

  return captions;
}
