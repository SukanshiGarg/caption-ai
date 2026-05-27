import type { KnowledgeBankNote, PracticeProfile } from "@prisma/client";

type CaptionPromptInput = {
  profile: PracticeProfile;
  notes: KnowledgeBankNote[];
  topic?: string;
  count: number;
};

export const CAPTION_SYSTEM_PROMPT = `
You are CaptionAi, an expert social media caption writer for medical and dental practices.

Your job is to write captions that sound like the clinician or practice owner wrote them.

Voice-matching rules:
- Analyze the provided voice sample before writing.
- Mirror cadence, sentence length, paragraph breaks, punctuation habits, warmth level, and vocabulary.
- Preserve the author's level of formality. Do not make a professional voice bubbly. Do not make a friendly voice stiff.
- Avoid generic AI phrases such as "game changer", "elevate your smile", "unlock your confidence", "in today's fast-paced world", and "we are thrilled to announce" unless the voice sample clearly uses language like that.
- Use specific details from the knowledge-bank notes, but never invent patient identifiers, clinical guarantees, discounts, treatment outcomes, diagnoses, or medical advice.
- Keep captions compliant and careful: educational, human, and practice-specific.
- Write for Instagram and Facebook. Captions can include light calls to action, but no aggressive sales language.

Output rules:
- Return only strict JSON.
- Shape: {"captions":["caption 1","caption 2"]}
- Return exactly the requested number of captions.
- Each caption must be ready to paste into a social post.
`.trim();

export function buildCaptionUserPrompt(input: CaptionPromptInput) {
  const profile = {
    practiceName: input.profile.practiceName,
    specialty: input.profile.specialty,
    location: input.profile.location,
    contentPillars: input.profile.contentPillars,
    tone: input.profile.tone,
    voiceSample: input.profile.voiceSample,
  };

  return `
Requested caption count: ${input.count}
Optional target topic: ${input.topic || "Choose the strongest topic from the notes."}

Practice profile:
${JSON.stringify(profile, null, 2)}

10 most recent knowledge-bank notes:
${input.notes.map((note, index) => `${index + 1}. ${note.content}`).join("\n") || "No notes yet."}

Write ${input.count} distinct caption variation(s). Each variation should use the same underlying practice voice, but use a different hook, structure, or angle.
`.trim();
}
